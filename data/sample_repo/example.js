// Example JavaScript file for testing DevInsight

function calculateTotal(items) {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    total += items[i].price * items[i].quantity;
  }
  return total;
}

function processOrder(order) {
  if (!order || !order.items) {
    throw new Error('Invalid order');
  }
  
  const total = calculateTotal(order.items);
  
  if (total > 1000) {
    return {
      ...order,
      total,
      discount: total * 0.1,
      finalTotal: total * 0.9
    };
  }
  
  return {
    ...order,
    total,
    discount: 0,
    finalTotal: total
  };
}

class OrderProcessor {
  constructor() {
    this.orders = [];
  }
  
  addOrder(order) {
    try {
      const processed = processOrder(order);
      this.orders.push(processed);
      return processed;
    } catch (error) {
      console.error('Error processing order:', error);
      throw error;
    }
  }
  
  getTotalRevenue() {
    return this.orders.reduce((sum, order) => sum + order.finalTotal, 0);
  }
}

module.exports = { calculateTotal, processOrder, OrderProcessor };




