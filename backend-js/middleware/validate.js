const { validationResult } = require('express-validator');

/**
 * Middleware that checks express-validator results and returns 422 on failure.
 * Use after express-validator check chains in route definitions.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      detail: 'Validation failed',
      errors: errors.array().map(e => ({
        field: e.path,
        message: e.msg,
        value: e.value
      }))
    });
  }
  next();
};

module.exports = { validate };
