import { z } from "zod";
const RoleSchema = z.enum(["STUDENT", "ADMIN", "DELIVERY"]);
const userSchema = z.object({
  role:RoleSchema,
  phone: z.string()
  .min(10)
  .max(10,{error:"Phone number must be exactly 10 digits"}),
  email: z.email()
    .min(5, { error: "Email should be at least 5 characters long" })
    .max(50, { error: "Email should be at most 50 characters long" })
    .optional(),
  name:z.string().min(3).max(30).optional(),
  password:z.string()
  .min(8,{error:"Password must be minimum 8 characters long"})
  .max(25,{error:"Password cannot be more than 25 characters"})
  .refine((val)=>{
      return(
        /[a-z]/.test(val)&&
        /[A-Z]/.test(val)&&
        /[^a-zA-Z0-9]/.test(val)
      )
  },{error:"Password must contain at least one uppercase letter, one lowercase letter and one special character"}
  )
});

const otpContactSchema = z.object({
  phone:z.string().min(13).max(13,{error:"Phone number must be exactly 10 digits"})
})

const otpValidationSchema = z.object({
  phone:z.string().min(13).max(13,{error:"Phone number must be exactly 13 digits"}),
  code:z.string().min(6).max(6,{error:"OTP code must be exactly 6 digits"})
})

const patchSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().min(3).max(30).optional(),
  password:z.string()
  .min(8,{error:"Password must be minimum 8 characters long"})
  .max(25,{error:"Password cannot be more than 25 characters"})
  .refine((val)=>{
      return(
        /[a-z]/.test(val)&&
        /[A-Z]/.test(val)&&
        /[^a-zA-Z0-9]/.test(val)
      )
  },{error:"Password must contain at least one uppercase letter, one lowercase letter and one special character"}
  ).optional()
})

const shopSchema = z.object({
  name:z.string(),
  contactPhone:z.string().min(10).max(10,{error:"Phone number must be exactly 10 digits"}),
  isActive:z.boolean(),
})



export {userSchema, otpContactSchema, otpValidationSchema, patchSchema, shopSchema}