import AuthSplitLayout from '@/Components/auth/AuthSplitLayout';
import { AuthField } from '@/Components/auth/AuthField';
import { ForwardMark } from '@/Components/site/Mark';
import { Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const PHONE_FORMAT_ERROR =
    'Use a valid Kenyan mobile number, for example 07XX XXX XXX.';

function digitsOnly(value) {
    return String(value || '')
        .replace(/[^\d]/g, '')
        .slice(0, 12);
}

/** Matches MobitechSms::normalizePhone for digit-only input. */
function isKenyanMobile(digits) {
    return /^(?:254|0)?([17]\d{8})$/.test(digits);
}

/** True while the value could still become a valid Kenya mobile. */
function canBecomeKenyanMobile(digits) {
    if (digits === '' || isKenyanMobile(digits)) {
        return true;
    }

    if (/^0$/.test(digits)) {
        return true;
    }

    if (/^0[17]\d{0,7}$/.test(digits)) {
        return true;
    }

    if (/^254$/.test(digits) || /^25$/.test(digits) || /^2$/.test(digits)) {
        return true;
    }

    if (/^254[17]\d{0,7}$/.test(digits)) {
        return true;
    }

    if (/^[17]\d{0,7}$/.test(digits)) {
        return true;
    }

    return false;
}

function phoneFieldError(digits) {
    if (digits === '' || canBecomeKenyanMobile(digits)) {
        return null;
    }

    return PHONE_FORMAT_ERROR;
}

export default function VerifyPhone({ status, phone: initialPhone = '', required = false }) {
    const { flash } = usePage().props;
    const [step, setStep] = useState(
        status === 'phone-verification-code-sent' ||
            flash?.status === 'phone-verification-code-sent'
            ? 'code'
            : 'phone',
    );

    const codeSent =
        status === 'phone-verification-code-sent' ||
        flash?.status === 'phone-verification-code-sent';

    const phoneForm = useForm({
        phone: digitsOnly(initialPhone),
        required: required ? 1 : 0,
    });

    const codeForm = useForm({
        code: '',
    });

    const phoneIsValid = isKenyanMobile(phoneForm.data.phone);

    const sendCode = (e) => {
        e.preventDefault();

        if (!isKenyanMobile(phoneForm.data.phone)) {
            phoneForm.setError('phone', PHONE_FORMAT_ERROR);

            return;
        }

        phoneForm.clearErrors('phone');
        phoneForm.post(route('phone.verification.send'), {
            preserveScroll: true,
            onSuccess: () => setStep('code'),
        });
    };

    const confirmCode = (e) => {
        e.preventDefault();
        codeForm.clearErrors('code');
        codeForm.post(route('phone.verification.confirm'), {
            onSuccess: () => codeForm.reset('code'),
        });
    };

    const resend = (e) => {
        e.preventDefault();
        phoneForm.post(route('phone.verification.send'), {
            preserveScroll: true,
            onSuccess: () => setStep('code'),
        });
    };

    return (
        <AuthSplitLayout
            title="Verify phone"
            variant="brand"
            panelTitle="Confirm your mobile"
            panelBody={
                required
                    ? 'We send a one-time SMS code before you can submit a listing for review.'
                    : 'We send a one-time SMS code so we can reach you. You will need this before a listing goes for review.'
            }
        >
            <div className="mb-7 text-center">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-earth-dusk sm:text-4xl">
                    {step === 'code' ? 'Enter the code' : 'Add your mobile'}
                </h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-olive-600">
                    {step === 'code' ? (
                        <>
                            We sent a 6-digit code by SMS
                            {phoneForm.data.phone ? (
                                <>
                                    {' '}
                                    to{' '}
                                    <span className="font-semibold text-olive-900">
                                        {phoneForm.data.phone}
                                    </span>
                                </>
                            ) : null}
                            .
                        </>
                    ) : (
                        'We will text a code to this number.'
                    )}
                </p>
            </div>

            {codeSent ? (
                <div className="mb-5 border border-emerald-600/30 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-900">
                    Code sent. Check your messages.
                </div>
            ) : null}

            {flash?.error ? (
                <div className="mb-5 border border-red-600/25 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900">
                    {flash.error}
                </div>
            ) : null}

            {step === 'phone' ? (
                <form onSubmit={sendCode} className="mx-auto max-w-md space-y-4">
                    <AuthField
                        id="phone"
                        label="Mobile number"
                        type="tel"
                        autoComplete="tel"
                        value={phoneForm.data.phone}
                        onChange={(e) => {
                            const phone = digitsOnly(e.target.value);
                            phoneForm.setData('phone', phone);

                            const liveError = phoneFieldError(phone);
                            if (liveError) {
                                phoneForm.setError('phone', liveError);
                            } else {
                                phoneForm.clearErrors('phone');
                            }
                        }}
                        error={phoneForm.errors.phone}
                        placeholder="07XX XXX XXX"
                    />
                    <button
                        type="submit"
                        disabled={phoneForm.processing || !phoneIsValid}
                        className="inline-flex w-full items-center justify-center gap-2 border border-olive-800 bg-olive-800 px-4 py-3.5 text-[15px] font-semibold text-white transition hover:border-mustard hover:bg-mustard hover:text-olive-950 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                        {phoneForm.processing ? 'Sending…' : 'Send code'}
                        {!phoneForm.processing ? (
                            <ForwardMark className="h-4 w-4" />
                        ) : null}
                    </button>
                </form>
            ) : (
                <form onSubmit={confirmCode} className="mx-auto max-w-md space-y-4">
                    <AuthField
                        id="code"
                        label="Verification code"
                        type="text"
                        autoComplete="one-time-code"
                        value={codeForm.data.code}
                        onChange={(e) => {
                            codeForm.clearErrors('code');
                            codeForm.setData(
                                'code',
                                e.target.value.replace(/[^\d]/g, '').slice(0, 6),
                            );
                        }}
                        error={codeForm.errors.code}
                        placeholder="6-digit code"
                    />
                    <button
                        type="submit"
                        disabled={codeForm.processing || codeForm.data.code.length < 6}
                        className="inline-flex w-full items-center justify-center gap-2 border border-olive-800 bg-olive-800 px-4 py-3.5 text-[15px] font-semibold text-white transition hover:border-mustard hover:bg-mustard hover:text-olive-950 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                        {codeForm.processing ? 'Verifying…' : 'Verify mobile'}
                        {!codeForm.processing ? (
                            <ForwardMark className="h-4 w-4" />
                        ) : null}
                    </button>
                </form>
            )}

            <div className="mx-auto mt-6 max-w-md space-y-3 text-center text-sm text-olive-600">
                {step === 'code' ? (
                    <p>
                        Didn’t get it?{' '}
                        <button
                            type="button"
                            onClick={resend}
                            disabled={phoneForm.processing}
                            className="font-semibold text-olive-900 underline underline-offset-2 transition hover:text-olive-950 disabled:opacity-55"
                        >
                            {phoneForm.processing ? 'Sending…' : 'Resend code'}
                        </button>
                        {' · '}
                        <button
                            type="button"
                            onClick={() => setStep('phone')}
                            className="font-semibold text-olive-900 underline underline-offset-2 transition hover:text-olive-950"
                        >
                            Change number
                        </button>
                    </p>
                ) : null}

                {required ? null : (
                    <Link
                        href={route('account.index')}
                        className="inline-block font-semibold text-olive-900 underline underline-offset-2 transition hover:text-olive-950"
                    >
                        Go to my account
                    </Link>
                )}
            </div>
        </AuthSplitLayout>
    );
}
