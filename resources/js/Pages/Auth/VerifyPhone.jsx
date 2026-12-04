import AuthSplitLayout from '@/Components/auth/AuthSplitLayout';
import { AuthField } from '@/Components/auth/AuthField';
import { ForwardMark } from '@/Components/site/Mark';
import { Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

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
        phone: String(initialPhone || '').replace(/[^\d]/g, ''),
        required: required ? 1 : 0,
    });

    const codeForm = useForm({
        code: '',
    });

    const sendCode = (e) => {
        e.preventDefault();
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
                    ? 'We send a one-time SMS code before you can submit a listing for review. Codes go to Kenya mobiles.'
                    : 'We send a one-time SMS code so we can reach you. Codes go to Kenya mobiles, and you will need this before a listing goes for review.'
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
                    <div>
                        <AuthField
                            id="phone"
                            label="Mobile number"
                            type="tel"
                            autoComplete="tel"
                            value={phoneForm.data.phone}
                            onChange={(e) => {
                                phoneForm.clearErrors('phone');
                                phoneForm.setData(
                                    'phone',
                                    e.target.value.replace(/[^\d]/g, '').slice(0, 12),
                                );
                            }}
                            error={phoneForm.errors.phone}
                            placeholder="07XX XXX XXX"
                        />
                        <p className="mt-2 text-xs leading-relaxed text-olive-500">
                            Kenya mobiles only for now, starting with 07 or 254.
                        </p>
                    </div>
                    <button
                        type="submit"
                        disabled={phoneForm.processing || !phoneForm.data.phone.trim()}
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

                {required ? (
                    <p>
                        You need a verified mobile before you submit a listing
                        for review. You can keep drafting meanwhile.
                    </p>
                ) : (
                    <>
                        <p>
                            You can keep browsing and drafting. Submit for
                            review unlocks after you verify.
                        </p>
                        <Link
                            href={route('account.index')}
                            className="inline-block font-semibold text-olive-900 underline underline-offset-2 transition hover:text-olive-950"
                        >
                            Go to my account
                        </Link>
                    </>
                )}
            </div>
        </AuthSplitLayout>
    );
}
