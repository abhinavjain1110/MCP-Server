// Sample test file
const { calculateTotal, processOrder, OrderProcessor } = require('./example');

describe('Order Processing', () => {
  test('calculates total correctly', () => {
    const items = [
      { price: 10, quantity: 2 },
      { price: 5, quantity: 3 }
    ];
    expect(calculateTotal(items)).toBe(35);
  });
  
  test('processes order with discount', () => {
    const order = {
      id: 1,
      items: [
        { price: 500, quantity: 3 }
      ]
    };
    const result = processOrder(order);
    expect(result.discount).toBeGreaterThan(0);
  });
});




