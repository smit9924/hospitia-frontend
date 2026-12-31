import { FormControl, FormGroup } from '@angular/forms';

export interface AccessTokenRenewalDto {
  accessToken: string;
  accessTokenExpiry: string;
  tokenType: string;
}

export interface LoginApiResponseDto extends AccessTokenRenewalDto {
  refreshToken: string;
  refreshTokenExpiry: string;
}

/** One selling point shown on the brand panel. */
export interface AuthBrandBenefit {
  icon: string;
  text: string;
}

export type SignupForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  username: FormControl<string>;
  email: FormControl<string>;
  password: FormControl<string>;
}>;
