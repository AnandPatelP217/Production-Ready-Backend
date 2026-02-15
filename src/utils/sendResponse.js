import { STATUS } from "../constants/statusCodes.js";

export const sendResponse = (
  res,
  statusCode = STATUS.OK,
  message = "Success",
  data,
) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
    status: statusCode,
  });
};
