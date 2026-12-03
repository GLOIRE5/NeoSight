// Remove fields the browser must never set itself
export function clean(body) {
  const { _id, owner, patient, createdAt, updatedAt, __v, ...rest } = body || {};
  return rest;
}

export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function handleError(res, err) {
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
}