import http from '@/api/http';

export interface RegisterData {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
    passwordConfirmation: string;
    recaptchaData?: string | null;
    turnstileToken?: string | null;
}

export interface RegisterResponse {
    complete: boolean;
    intended?: string;
}

export default (data: RegisterData): Promise<RegisterResponse> => {
    return new Promise((resolve, reject) => {
        http.get('/sanctum/csrf-cookie')
            .catch(() => undefined)
            .then(() =>
                http.post('/auth/register', {
                    /* eslint-disable camelcase */
                    name_first: data.firstName,
                    name_last: data.lastName,
                    username: data.username,
                    email: data.email,
                    password: data.password,
                    password_confirmation: data.passwordConfirmation,
                    'g-recaptcha-response': data.recaptchaData,
                    'cf-turnstile-response': data.turnstileToken,
                    /* eslint-enable camelcase */
                })
            )
            .then((response) => {
                if (!(response.data instanceof Object)) {
                    return reject(new Error('An error occurred while processing the registration request.'));
                }

                return resolve({
                    complete: response.data.data?.complete ?? true,
                    intended: response.data.data?.intended || '/',
                });
            })
            .catch(reject);
    });
};
