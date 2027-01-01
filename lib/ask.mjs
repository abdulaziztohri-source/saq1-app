/** الاتصال بنموذج Claude. المفتاح يضيفه Netlify تلقائيًا (AI Gateway)، أو ANTHROPIC_API_KEY في الإعدادات. */
import Anthropic from '@anthropic-ai/sdk';

const MODELS = () => [process.env.DRAW_MODEL, 'claude-opus-5-6', 'claude-opus-5-5', 'claude-sonnet-5-5'].filter((m, i, a) => m && a.indexOf(m) === i);
export const ready = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
/** يقرأ JSON من الرد حتى لو سبقه أو تبعه كلام */
export const parse = (t) => { try { return JSON.parse(t); } catch { return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } };

export function asker(client = new Anthropic({ timeout: 240e3, maxRetries: 1 })) {
  let way = null; // أول طريقة تنجح نستمر عليها
  const ways = MODELS().flatMap((model, i) => (i ? [[model, false]] : [[model, true], [model, false]]));
  return async function ask(system, user, schema, effort = 'medium') {
    let last;
    for (const [model, beta] of way ? [way] : ways) {
      const body = { model, max_tokens: 16000, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: user }], output_config: { effort, format: { type: 'json_schema', schema } } };
      for (let n = 0; n < 2; n++) {
        let r;
        try {
          r = beta ? await client.beta.messages.create({ ...body, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) : await client.messages.create(body);
        } catch (e) {
          last = e;
          // نموذج أو خاصية غير متاحة في هذا الحساب: نجرب التالي. غير ذلك خطأ حقيقي
          if (e instanceof Anthropic.NotFoundError || e instanceof Anthropic.BadRequestError || e instanceof Anthropic.PermissionDeniedError) break;
          throw e;
        }
        if (r.stop_reason === 'end_turn') {
          const t = r.content.filter((b) => b.type === 'text').pop()?.text;
          try { const v = parse(t ?? ''); way = [model, beta]; return v; } catch (e) { last = e; continue; }
        }
        last = new Error(`stop: ${r.stop_reason}`);
        if (r.stop_reason === 'refusal') break;
      }
    }
    throw last;
  };
}
