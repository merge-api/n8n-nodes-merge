import type { IExecuteFunctions } from 'n8n-workflow';

/**
 * Resolves `{{ }}` expressions that the workflow author typed into a JSON
 * parameter left in fixed mode. n8n only resolves expressions in expression
 * mode, but users often write `{"id": "{{ $json.id }}"}` in fixed mode and
 * expect it to work per item.
 *
 * Only the parameter as stored in the workflow is evaluated, and only when it
 * is fixed-mode text. In expression mode (stored value starts with `=`, which
 * includes `$fromAI` parameters an AI agent fills) n8n has already resolved
 * the value, and the result can contain text from the model or from item
 * data. Evaluating that again would run untrusted text as code, so the
 * resolved value is returned unchanged.
 */
export function resolveFixedModeExpressions(
	ctx: IExecuteFunctions,
	parameterPath: string,
	value: unknown,
	itemIndex: number,
): unknown {
	let stored: unknown = ctx.getNode().parameters;
	for (const key of parameterPath.split('.')) {
		stored = typeof stored === 'object' && stored !== null
			? (stored as Record<string, unknown>)[key]
			: undefined;
	}

	if (typeof stored !== 'string' || stored.startsWith('=') || !stored.includes('{{')) {
		return value;
	}

	try {
		// evaluateExpression adds the leading `=` itself.
		return ctx.evaluateExpression(stored, itemIndex);
	} catch {
		// Leave as-is; the caller's JSON.parse surfaces a useful error.
		return value;
	}
}
