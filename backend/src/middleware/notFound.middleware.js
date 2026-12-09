import AppError from "../utils/AppError.js";

const notFound = (req, res, next) => {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl.split("?")[0]}`));
};

export default notFound;
