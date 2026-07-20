class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

function readJson(req, maximumBytes = 16 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let tooLarge = false;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maximumBytes) {
        tooLarge = true;
      } else {
        chunks.push(chunk);
      }
    });

    req.on('end', () => {
      if (tooLarge) {
        return reject(new HttpError(413, 'Request body is too large'));
      }

      const rawBody = Buffer.concat(chunks).toString('utf8');
      if (!rawBody) return resolve({});

      try {
        return resolve(JSON.parse(rawBody));
      } catch (error) {
        return reject(new HttpError(400, 'Request body must be valid JSON'));
      }
    });

    req.on('error', reject);
  });
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'x-content-type-options': 'nosniff',
  });
  res.end(payload);
}

module.exports = { HttpError, readJson, sendJson };
