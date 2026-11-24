import Joi from "joi";

export const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  phone: Joi.string()
    .pattern(/^0[71]\d{8}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Phone must be a valid Kenyan number, e.g. 0712345678",
    }),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const propertySchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  address: Joi.string().max(255).allow("", null),
});

export const unitSchema = Joi.object({
  house_number: Joi.string().max(50).required(),
  rent_amount: Joi.number().positive().precision(2).required(),
});

export const tenantSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  phone: Joi.string()
    .pattern(/^0[71]\d{8}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Phone must be a valid Kenyan number, e.g. 0712345678",
    }),
  email: Joi.string().email().allow("", null),
});

export const paymentSchema = Joi.object({
  month: Joi.string().max(20).required(),
  due_date: Joi.date().iso().required(),
  amount: Joi.number().positive().precision(2), // optional - fallback to rent_amount if not provided
});

export const stkPushSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^0[71]\d{8}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Phone must be a valid Kenyan number, e.g. 0712345678",
    }),
});
