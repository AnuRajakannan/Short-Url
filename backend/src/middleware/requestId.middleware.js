import crypto from "node:crypto";

const SAFE_ID = /^[\w-]{8,64}$/;

// Correlates a client report with server logs. Accepts a sane incoming
// X-Request-Id (from a load balancer) or generates one.
const requestId = (req, res, next) => {
  const incoming = req.get("x-request-id");
  req.id = incoming && SAFE_ID.test(incoming) ? incoming : crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id);
  next();
};

export default requestId;
