import { safeNext } from '@/lib/auth';

const ERRORS: Record<string, string> = {
  config:
    'Најавата не е подесена на серверот. Проверете ги AUTH_SECRET, GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET.',
  cancelled: 'Најавата е прекината.',
  invalid: 'Непотполн одговор од Google. Обидете се повторно.',
  expired: 'Најавата истече пред да заврши. Обидете се повторно.',
  google: 'Google не ја потврди најавата.',
  forbidden: 'Оваа сметка нема пристап до админ панелот.',
  blocked: 'Оваа сметка е блокирана. Обратете се во продавницата.'
};

export default async function SignInPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string; error?: string; email?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const error = params.error ? (ERRORS[params.error] ?? ERRORS.invalid) : null;

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Најава</h1>
        <p className="mt-2 text-sm text-gray-500">
          Најавете се со Google за да испратите барање и да го следите неговиот статус. Не се
          потребни лозинки и не се врши онлајн плаќање.
        </p>

        {error && (
          <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            {params.email && <span className="mt-1 block font-medium">{params.email}</span>}
          </p>
        )}

        <a
          href={`/api/auth/google?next=${encodeURIComponent(next)}`}
          className="mt-6 flex items-center justify-center gap-3 rounded-md bg-primary-500 px-4 py-3 text-sm font-medium text-white hover:bg-primary-600"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
            <path d="M21.6 12.23c0-.73-.07-1.43-.19-2.1H12v4.26h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.68Z" />
            <path d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A10 10 0 0 0 12 22Z" />
            <path d="M6.41 13.92a6 6 0 0 1 0-3.84V7.5H3.07a10 10 0 0 0 0 9l3.34-2.58Z" />
            <path d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.96 2.98 14.7 2 12 2a10 10 0 0 0-8.93 5.5l3.34 2.58C7.2 7.72 9.4 5.96 12 5.96Z" />
          </svg>
          Најава со Google
        </a>
      </div>
    </div>
  );
}
