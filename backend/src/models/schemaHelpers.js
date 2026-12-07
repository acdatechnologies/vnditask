/**
 * Normalizes Mongoose JSON output so every document exposes `id`
 * and omits internal `__v` / `_id` fields.
 */
export function applyIdTransform(schema, extraHiddenFields = []) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret) => {
      if (!ret.id && ret._id) {
        ret.id = ret._id.toString();
      }
      delete ret._id;
      for (const field of extraHiddenFields) {
        delete ret[field];
      }
      return ret;
    },
  });
}
