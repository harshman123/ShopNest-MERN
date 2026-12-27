const Order = require('../model/Order');
const sendEmail = require('../utils/sendEmail');

// Create a new order
const createOrder = async (req, res) => {
    try {
        const { items, totalAmount, address, paymentId } = req.body;

        if (!items || items.length === 0 || !totalAmount || !address) {
            return res.status(400).json({
                message: 'Invalid order data'
            });
        } else {
            const order = new Order({
                user: req.user._id,
                items,
                totalAmount,
                address,
                paymentId
            });

            await order.save();

            const message = `Dear ${req.user.name},

Thank you for your order! Your order has been successfully created with the following details:

Order ID: ${order._id}
Total Amount: ₹${totalAmount}
Shipping Address: ${address.fullName}, ${address.street}, ${address.city}, ${address.postalCode}, ${address.country}

We will notify you once your order is shipped.

Best regards,
ShopNest Team`;

            await sendEmail(
                req.user.email,
                'Order Created',
                message
            );

            res.status(201).json({
                message: 'Order created successfully',
                order
            });
        }
    } catch (error) {
        console.error('Order creation error:', error);

        res.status(500).json({
            message: 'Error creating order'
        });
    }
};

const myOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).populate('items.productId', 'name price');

        res.json(orders);

    } catch (error) {
        console.error('Error fetching orders:', error);

        res.status(500).json({
            message: 'Error fetching orders'
        });
    }
};

const getOrders = async (req, res) => {
    try {
        const orders = await Order.find({})
            .populate('user', '_id name');

        res.json(orders);

    } catch (error) {
        console.error('Error fetching orders:', error);

        res.status(500).json({
            message: 'Error fetching orders'
        });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!['pending', 'shipped', 'delivered'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid order status'
            });
        }

        const order = await Order.findById(req.params.id);

        if (order) {
            order.status = status;

            await order.save();

            res.json({
                message: 'Order status updated',
                order
            });
        } else {
            res.status(404).json({
                message: 'Order not found'
            });
        }

    } catch (error) {
        console.error('Error updating order status:', error);

        res.status(500).json({
            message: 'Error updating order status'
        });
    }
};


module.exports = {
    createOrder,
    myOrders,
    getOrders,
    updateOrderStatus
};