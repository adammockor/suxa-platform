'use client';

import Button from '@/components/ui/Button';
import { postData } from '@/utils/helpers';

import { useRouter } from 'next/navigation';

export default function ManageSubscriptionButton() {
  const router = useRouter();
  const redirectToCustomerPortal = async () => {
    try {
      const { url } = await postData({
        url: '/api/create-portal-link'
      });
      router.push(url);
    } catch (error) {
      if (error) return alert((error as Error).message);
    }
  };

  return (
    <div className="flex flex-col items-start justify-between sm:flex-row sm:items-center">
      <p className="pb-4 sm:pb-0">
        Spravujte svoj členský príspevok cez Stripe.
      </p>
      <Button
        variant="slim"
        cta={false}
        onClick={redirectToCustomerPortal}
      >
        Otvoriť zákaznícky portál
      </Button>
    </div>
  );
}
