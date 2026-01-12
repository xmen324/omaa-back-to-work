/**
 * Back to Previous Work - Server
 * Express backend for Stripe integration
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Stripe
const stripe = process.env.STRIPE_SECRET_KEY
    ? require('stripe')(process.env.STRIPE_SECRET_KEY)
    : null;

// Middleware
app.use(cors());

// Raw body parser for Stripe webhooks (must be before express.json)
app.use('/api/webhook/stripe', express.raw({ type: 'application/json' }));

app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Stripe: Create Checkout Session
app.post('/api/create-checkout-session', async (req, res) => {
    if (!stripe) {
        return res.status(500).json({ error: 'Stripe not configured' });
    }

    try {
        const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
        const { plan } = req.body; // 'monthly' or 'annual'

        // Use annual price if specified, otherwise default to monthly
        const priceId = plan === 'annual'
            ? process.env.STRIPE_ANNUAL_PRICE_ID
            : process.env.STRIPE_MONTHLY_PRICE_ID;

        if (!priceId) {
            return res.status(500).json({ error: 'Price ID not configured' });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            line_items: [{
                price: priceId,
                quantity: 1,
            }],
            subscription_data: {
                trial_period_days: 7,
            },
            success_url: `${baseUrl}/app.html?session_id={CHECKOUT_SESSION_ID}&status=success`,
            cancel_url: `${baseUrl}/?status=cancelled`,
        });

        res.json({ sessionId: session.id, url: session.url });
    } catch (error) {
        console.error('Checkout session error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Stripe: Verify Session
app.get('/api/verify-session', async (req, res) => {
    if (!stripe) {
        return res.status(500).json({ valid: false, error: 'Stripe not configured' });
    }

    const { session_id } = req.query;

    if (!session_id) {
        return res.json({
            valid: false,
            error: 'No session ID provided'
        });
    }

    try {
        const session = await stripe.checkout.sessions.retrieve(session_id);

        if (!session.customer) {
            return res.json({
                valid: false,
                error: 'No customer found for this session'
            });
        }

        if (!session.subscription) {
            return res.json({
                valid: false,
                error: 'No subscription found'
            });
        }

        const subscription = await stripe.subscriptions.retrieve(session.subscription);
        const isTrialing = subscription.status === 'trialing';
        const isActive = subscription.status === 'active';
        const canAccess = isTrialing || isActive;

        res.json({
            valid: true,
            customerId: session.customer,
            subscriptionId: subscription.id,
            status: subscription.status,
            isTrialing,
            canAccess,
            trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null
        });
    } catch (error) {
        console.error('Verify session error:', error);
        res.json({
            valid: false,
            error: error.message
        });
    }
});

// Stripe: Webhook Handler
app.post('/api/webhook/stripe', async (req, res) => {
    if (!stripe) {
        return res.status(400).json({ error: 'Stripe not configured' });
    }

    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        if (webhookSecret) {
            event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        } else {
            event = JSON.parse(req.body);
        }
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    switch (event.type) {
        case 'checkout.session.completed':
            console.log('Checkout completed:', event.data.object.id);
            break;
        case 'customer.subscription.updated':
            console.log('Subscription updated:', event.data.object.id, event.data.object.status);
            break;
        case 'customer.subscription.deleted':
            console.log('Subscription deleted:', event.data.object.id);
            break;
        case 'invoice.payment_succeeded':
            console.log('Payment succeeded:', event.data.object.id);
            break;
        case 'invoice.payment_failed':
            console.log('Payment failed:', event.data.object.id);
            break;
        default:
            console.log('Unhandled event type:', event.type);
    }

    res.json({ received: true });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        stripe: !!stripe
    });
});

// Serve index.html for root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve index.html for all other routes (SPA fallback)
app.get('*', (req, res) => {
    if (!req.path.includes('.')) {
        res.sendFile(path.join(__dirname, 'index.html'));
    }
});

app.listen(PORT, () => {
    console.log(`Back to Previous Work server running on port ${PORT}`);
    console.log(`Stripe configured: ${!!stripe}`);
});
