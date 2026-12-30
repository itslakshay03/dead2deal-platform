import zlib from 'node:zlib';

/**
 * Compresses JSON and HTML responses with gzip or brotli.
 *
 * The `compression` package is not a dependency of this build, so this uses Node's own zlib
 * rather than adding one. It buffers the response so it can decide on the finished body:
 * small responses are sent as they are, because a 200-byte payload costs more in headers and
 * CPU than it saves; responses that are already encoded, empty, or streaming (server-sent
 * events) pass straight through.
 */
const MIN_BYTES = 1024;

function chooseEncoding(req) {
  const accept = String(req.headers['accept-encoding'] || '');
  // Brotli first: it is smaller, and every browser that advertises it can decode it.
  if (/\bbr\b/.test(accept)) return 'br';
  if (/\bgzip\b/.test(accept)) return 'gzip';
  return null;
}

export function compress(req, res, next) {
  const encoding = chooseEncoding(req);
  if (!encoding || req.method === 'HEAD') return next();

  const write = res.write.bind(res);
  const end = res.end.bind(res);
  let chunks = [];
  let size = 0;
  let passthrough = false;

  const vary = String(res.getHeader('Vary') || '');
  if (!/accept-encoding/i.test(vary)) {
    res.setHeader('Vary', vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding');
  }

  const toBuffer = (chunk, enc) => (typeof chunk === 'string'
    ? Buffer.from(chunk, typeof enc === 'string' ? enc : 'utf8')
    : chunk);

  res.write = function (chunk, enc, cb) {
    if (passthrough) return write(chunk, enc, cb);
    if (chunk) {
      const buf = toBuffer(chunk, enc);
      chunks.push(buf);
      size += buf.length;
    }
    // The callback belongs to the caller's flow control; the data is held here, so it is safe
    // to call it straight away.
    const callback = typeof enc === 'function' ? enc : cb;
    if (typeof callback === 'function') callback();
    return true;
  };

  res.end = function (chunk, enc, cb) {
    const callback = typeof chunk === 'function' ? chunk : (typeof enc === 'function' ? enc : cb);
    if (passthrough) return end(chunk, enc, cb);
    if (chunk && typeof chunk !== 'function') {
      const buf = toBuffer(chunk, enc);
      chunks.push(buf);
      size += buf.length;
    }

    const body = Buffer.concat(chunks);
    chunks = null;

    const type = String(res.getHeader('Content-Type') || '');
    const alreadyEncoded = Boolean(res.getHeader('Content-Encoding'));
    const noBody = res.statusCode === 204 || res.statusCode === 304 || body.length === 0;
    const streaming = /event-stream/i.test(type);

    if (alreadyEncoded || noBody || streaming || body.length < MIN_BYTES) {
      res.setHeader('Content-Length', body.length);
      return end(body, callback);
    }

    const done = (err, out) => {
      if (err) {
        // Compression is an optimisation; if it fails, the response still goes out.
        res.setHeader('Content-Length', body.length);
        return end(body, callback);
      }
      res.setHeader('Content-Encoding', encoding);
      res.setHeader('Content-Length', out.length);
      return end(out, callback);
    };

    if (encoding === 'br') {
      zlib.brotliCompress(body, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
      }, done);
    } else {
      zlib.gzip(body, done);
    }
  };

  next();
}

export default compress;
