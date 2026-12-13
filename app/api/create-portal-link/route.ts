import { authenticatedClient } from '@/app/supabase-mutations';
import { stripe } from '@/utils/stripe';
import { createOrRetrieveCustomer } from '@/utils/supabase-admin';
import { getURL } from '@/utils/helpers';

export async function POST(req: Request) {
  if (req.method === 'POST') {
    const headers = new Headers();
    try {
      const { user } = await authenticatedClient(headers);
      if (!user) {
        return Response.json(
          { error: { statusCode: 401, message: 'Unauthorized' } },
          { status: 401, headers }
        );
      }
      const customer = await createOrRetrieveCustomer({
        uuid: user.id,
        email: user.email || ''
      });

      if (!customer) throw Error('Could not get customer');
      const { url } = await stripe.billingPortal.sessions.create({
        customer,
        return_url: new URL('/member', getURL()).href
      });
      return new Response(JSON.stringify({ url }), {
        status: 200,
        headers
      });
    } catch (err: any) {
      console.log(err);
      return new Response(
        JSON.stringify({ error: { statusCode: 500, message: err.message } }),
        {
          status: 500,
          headers
        }
      );
    }
  } else {
    return new Response('Method Not Allowed', {
      headers: { Allow: 'POST' },
      status: 405
    });
  }
}
