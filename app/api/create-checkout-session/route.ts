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
      const { price, quantity = 1, metadata = {} } = await req.json();
      const customer = await createOrRetrieveCustomer({
        uuid: user.id,
        email: user.email || ''
      });

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        billing_address_collection: 'required',
        customer,
        customer_update: {
          address: 'auto'
        },
        line_items: [
          {
            price: price.id,
            quantity
          }
        ],
        mode: 'subscription',
        allow_promotion_codes: true,
        subscription_data: {
          trial_from_plan: true,
          metadata
        },
        success_url: `${getURL()}member/thank-you`,
        cancel_url: `${getURL()}member`
      });

      if (session) {
        return new Response(JSON.stringify({ sessionId: session.id }), {
          status: 200,
          headers
        });
      } else {
        return new Response(
          JSON.stringify({
            error: { statusCode: 500, message: 'Session is not defined' }
          }),
          { status: 500, headers }
        );
      }
    } catch (err: any) {
      console.log(err);
      return new Response(JSON.stringify(err), { status: 500, headers });
    }
  } else {
    return new Response('Method Not Allowed', {
      headers: { Allow: 'POST' },
      status: 405
    });
  }
}
