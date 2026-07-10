export class OllamaClient {
  constructor({ endpoint, modelName, fetchImpl = globalThis.fetch }) {
    this.endpoint = endpoint;
    this.modelName = modelName;
    this.fetch = fetchImpl;
  }

  async generateJson({ system, user, temperature = 0.9 }) {
    let response;

    try {
      response = await this.fetch(chatUrl(this.endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.modelName,
          stream: false,
          format: 'json',
          options: {
            temperature,
          },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      });
    } catch (error) {
      throw normalizeFetchError(error, this.endpoint);
    }

    if (!response.ok) {
      throwOperationalError(`LLM request failed with ${response.status}.`, 502);
    }

    const payload = await response.json();
    const content = payload?.message?.content ?? payload?.response;
    if (typeof content !== 'string' || content.trim() === '') {
      throw new Error('LLM response did not include JSON content.');
    }

    try {
      return parseJsonContent(content);
    } catch (error) {
      throw normalizeJsonParseError(error);
    }
  }
}

export function chatUrl(endpoint) {
  const url = new URL(endpoint);
  const pathname = url.pathname.replace(/\/+$/, '');

  if (pathname && pathname !== '/api/chat') {
    return url.toString();
  }

  url.pathname = '/api/chat';
  return url.toString();
}

export function parseJsonContent(content) {
  const trimmed = stripCodeFence(content.trim());
  const candidates = uniqueCandidates([
    trimmed,
    extractJsonObject(trimmed),
    repairJsonSyntax(trimmed),
    repairJsonSyntax(extractJsonObject(trimmed)),
  ]);

  let lastError;

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError ?? new SyntaxError('LLM response was not valid JSON.');
}

export function repairJsonSyntax(content) {
  if (!content) {
    return content;
  }

  return closeJsonContainers(
    content
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/}\s*{/g, '},{')
      .replace(/]\s*{/g, '],{')
      .replace(/}\s*"/g, '},"')
      .replace(/]\s*"/g, '],"')
      .replace(/"(\s+)"/g, '","'),
  );
}

export function normalizeJsonParseError(error) {
  return operationalError(
    `The LLM returned malformed JSON that GamesAtHome could not repair: ${error.message}`,
    502,
  );
}

function stripCodeFence(content) {
  const match = content.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : content;
}

function extractJsonObject(content) {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    return content;
  }

  return content.slice(start, end + 1);
}

function uniqueCandidates(candidates) {
  return [...new Set(candidates.filter((candidate) => typeof candidate === 'string' && candidate.trim() !== ''))];
}

function closeJsonContainers(content) {
  const stack = [];
  let inString = false;
  let escaped = false;

  for (const char of content) {
    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === '\\' && inString) {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) {
      continue;
    }

    if (char === '{') {
      stack.push('}');
    } else if (char === '[') {
      stack.push(']');
    } else if ((char === '}' || char === ']') && stack.at(-1) === char) {
      stack.pop();
    }
  }

  if (inString) {
    return content;
  }

  return `${content}${stack.reverse().join('')}`;
}

export function normalizeFetchError(error, endpoint) {
  const cause = error?.cause;
  const reason = `${cause?.code ?? ''} ${cause?.reason ?? ''} ${cause?.message ?? ''}`;

  if (reason.includes('ERR_SSL_WRONG_VERSION_NUMBER') || reason.includes('wrong version number')) {
    const url = new URL(endpoint);
    const suggested = new URL(endpoint);
    suggested.protocol = 'http:';
    return operationalError(
      `Could not reach the LLM endpoint over HTTPS. The server at ${url.host} appears to be speaking plain HTTP, so change LLM_ENDPOINT to start with ${suggested.protocol}// instead of https://.`,
      502,
    );
  }

  if (cause?.code === 'ECONNREFUSED') {
    return operationalError('Could not connect to the LLM endpoint. Make sure the local model server is running.', 502);
  }

  return operationalError('Could not reach the LLM endpoint. Check LLM_ENDPOINT and your local model server.', 502);
}

function throwOperationalError(message, statusCode) {
  throw operationalError(message, statusCode);
}

function operationalError(message, statusCode) {
  const nextError = new Error(message);
  nextError.statusCode = statusCode;
  nextError.isOperational = true;
  return nextError;
}
