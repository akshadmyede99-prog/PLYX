/**
 * Generic Validation Middleware Wrapper
 * 
 * This middleware wraps Joi validation schemas. It executes validation on the request body.
 * If validation fails, it returns a 400 Bad Request with a clean list of all formatting errors.
 * If validation succeeds, it sanitizes the input and passes control to the next handler.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
  // Validate the request scope (body, query, etc.) against the schema
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,   // Validate the entire schema and return all errors, not just stop at the first failure.
    stripUnknown: true, // Strip out any fields that are not defined in the validation schema (prevents parameter injection).
  });

  if (error) {
    // Format the error details into a developer-friendly key-value structure
    const errorDetails = error.details.map((err) => ({
      field: err.path.join('.'),
      message: err.message.replace(/['"]/g, ''), // Clean up quotes from Joi's default error messages
    }));

    return res.status(400).json({
      status: 'fail',
      message: 'Validation failed',
      errors: errorDetails,
    });
  }

  // Replace req[source] with the validated, sanitized value (strips out unrecognized inputs)
  if (source === 'query') {
    // Overwrite properties individually since req.query has only a getter on the prototype
    Object.keys(req.query).forEach((key) => delete req.query[key]);
    Object.assign(req.query, value);
  } else {
    req[source] = value;
  }
  next();
};

export default validate;
