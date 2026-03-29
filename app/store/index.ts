// app/store/index.ts
export { default as useRegisterStore } from './register-store';
export { useRegister } from './register-store';
export type {
  IdentityData,
  NormalAccountData,
  BusinessAccountData,
  AccountStatus,
  RegisterState,
} from './register-store';

export {
  fileToBase64,
  uploadFileToServer,
  createObjectURL,
  revokeObjectURL,
  validateStepData,
} from './register-store';