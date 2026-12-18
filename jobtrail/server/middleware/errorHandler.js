// Central error handler: catches every error passed via next(err)
// and turns it into the JSON error shape the API spec defines.
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Server Error';
  let errors = [];

  // Mongoose duplicate key (e.g. registering with an existing email)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `Duplicate value for ${field}`;
    errors = [{ field, message: `${field} already in use` }];
  }

  // Mongoose CastError (e.g. an invalid ObjectId in the URL)
  if (err.name === 'CastError') {
    statusCode = 404;
    message = 'Resource not found';
  }

  // Mongoose validation error (e.g. a required field missing on save)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(e => e.message).join(', ');
    errors = Object.values(err.errors).map(e => ({ field: e.path, message: e.message }));
  }

  console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};

export default errorHandler;