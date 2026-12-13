import { getUser } from '@/app/supabase-server';
import AuthUI from './AuthUI';

import { redirect } from 'next/navigation';

export default async function SignIn() {
  const user = await getUser();

  if (user) {
    return redirect('/');
  }

  return (
    <div className="mt-16">
      <div className="align-center">
        <h1 className="text-center">Prihlásenie</h1>
        <p className="mb-8 text-center">
          Pre prihlásenie do členskej zóny zadaj svoj e-mail
        </p>
      </div>
      <div className="flex flex-col justify-between max-w-lg p-3 m-auto w-80 ">
        <AuthUI />
      </div>
    </div>
  );
}
