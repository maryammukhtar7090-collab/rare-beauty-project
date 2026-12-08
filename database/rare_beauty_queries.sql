-- =====================================================================
-- Rare Beauty Store  |  Result queries for the class presentation
-- Run rare_beauty_db.sql first, then run these one by one
-- (put the cursor on a query and press Ctrl + Enter in Workbench)
-- =====================================================================
USE rare_beauty_db;

-- ---------------------------------------------------------------------
-- PART A: every table on its own
-- ---------------------------------------------------------------------
SELECT * FROM categories;
SELECT * FROM products;
SELECT * FROM users;
SELECT * FROM addresses;
SELECT * FROM cart;
SELECT * FROM cart_items;
SELECT * FROM reviews;
SELECT * FROM orders;
SELECT * FROM order_items;
SELECT * FROM payments;
SELECT * FROM shipments;

-- ---------------------------------------------------------------------
-- PART B: results that use the relationships in the ERD
-- ---------------------------------------------------------------------

-- Q1. Category tree (self relation "parent of")
SELECT parent.name AS main_category,
       child.name  AS sub_category,
       child.description
FROM categories AS child
JOIN categories AS parent ON child.parent_id = parent.category_id
ORDER BY parent.category_id, child.category_id;

-- Q2. Products with their category and main category (category "has" products)
SELECT p.product_id, p.sku, p.name AS product, c.name AS category,
       parent.name AS main_category, p.price, p.stock_quantity
FROM products AS p
JOIN categories AS c ON p.category_id = c.category_id
LEFT JOIN categories AS parent ON c.parent_id = parent.category_id
ORDER BY main_category, category, p.name;

-- Q3. Number of products and average price in each main category
SELECT parent.name AS main_category,
       COUNT(p.product_id) AS total_products,
       ROUND(AVG(p.price), 2) AS average_price,
       MIN(p.price) AS cheapest,
       MAX(p.price) AS most_expensive
FROM products AS p
JOIN categories AS c ON p.category_id = c.category_id
JOIN categories AS parent ON c.parent_id = parent.category_id
GROUP BY parent.category_id, parent.name
ORDER BY total_products DESC;

-- Q4. What is in each customer's cart right now (users "own" cart, cart "contains" items)
SELECT u.full_name, ct.cart_id, p.name AS product, ci.quantity, p.price,
       ci.quantity * p.price AS line_total, ci.added_at
FROM cart AS ct
JOIN users AS u        ON ct.user_id = u.user_id
JOIN cart_items AS ci  ON ci.cart_id = ct.cart_id
JOIN products AS p     ON ci.product_id = p.product_id
ORDER BY u.full_name, ci.added_at;

-- Q5. Cart total for each customer
SELECT u.full_name,
       COUNT(ci.cart_item_id)            AS items,
       COALESCE(SUM(ci.quantity), 0)     AS total_quantity,
       COALESCE(SUM(ci.quantity * p.price), 0) AS cart_total
FROM cart AS ct
JOIN users AS u           ON ct.user_id = u.user_id
LEFT JOIN cart_items AS ci ON ci.cart_id = ct.cart_id
LEFT JOIN products AS p    ON ci.product_id = p.product_id
GROUP BY ct.cart_id, u.full_name
ORDER BY cart_total DESC;

-- Q6. Full order details: customer, shipping address and items
SELECT o.order_id, o.order_date, u.full_name AS customer,
       a.city, a.street, p.name AS product, oi.quantity, oi.unit_price,
       oi.quantity * oi.unit_price AS line_total, o.status
FROM orders AS o
JOIN users AS u        ON o.user_id = u.user_id
JOIN addresses AS a    ON o.address_id = a.address_id
JOIN order_items AS oi ON oi.order_id = o.order_id
JOIN products AS p     ON oi.product_id = p.product_id
ORDER BY o.order_id, oi.order_item_id;

-- Q7. Order, payment and shipment status together
SELECT o.order_id, u.full_name, o.total_amount, o.status AS order_status,
       pay.method, pay.status AS payment_status, pay.transaction_id,
       s.courier, s.tracking_number, s.status AS shipment_status
FROM orders AS o
JOIN users AS u          ON o.user_id = u.user_id
LEFT JOIN payments AS pay ON pay.order_id = o.order_id
LEFT JOIN shipments AS s  ON s.order_id = o.order_id
ORDER BY o.order_date DESC;

-- Q8. Best selling products (cancelled orders not counted)
SELECT p.name AS product,
       SUM(oi.quantity) AS units_sold,
       SUM(oi.quantity * oi.unit_price) AS revenue
FROM order_items AS oi
JOIN orders AS o   ON oi.order_id = o.order_id
JOIN products AS p ON oi.product_id = p.product_id
WHERE o.status <> 'cancelled'
GROUP BY p.product_id, p.name
ORDER BY units_sold DESC, revenue DESC
LIMIT 5;

-- Q9. Revenue by main category
SELECT parent.name AS main_category,
       SUM(oi.quantity * oi.unit_price) AS revenue
FROM order_items AS oi
JOIN orders AS o          ON oi.order_id = o.order_id
JOIN products AS p        ON oi.product_id = p.product_id
JOIN categories AS c      ON p.category_id = c.category_id
JOIN categories AS parent ON c.parent_id = parent.category_id
WHERE o.status <> 'cancelled'
GROUP BY parent.name
ORDER BY revenue DESC;

-- Q10. Average rating of each reviewed product (product "receives" reviews)
SELECT p.name AS product,
       COUNT(r.review_id)      AS total_reviews,
       ROUND(AVG(r.rating), 1) AS average_rating
FROM products AS p
JOIN reviews AS r ON r.product_id = p.product_id
GROUP BY p.product_id, p.name
ORDER BY average_rating DESC, total_reviews DESC;

-- Q11. Reviews with the customer who wrote them (user "writes" reviews)
SELECT u.full_name, p.name AS product, r.rating, r.comment, r.created_at
FROM reviews AS r
JOIN users AS u    ON r.user_id = u.user_id
JOIN products AS p ON r.product_id = p.product_id
ORDER BY r.created_at DESC;

-- Q12. Customers and how much they have spent
SELECT u.user_id, u.full_name, u.email,
       COUNT(o.order_id) AS total_orders,
       COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total_amount END), 0) AS total_spent
FROM users AS u
LEFT JOIN orders AS o ON o.user_id = u.user_id
WHERE u.role = 'customer'
GROUP BY u.user_id, u.full_name, u.email
ORDER BY total_spent DESC;

-- Q13. Customers who have never placed an order
SELECT u.full_name, u.email, u.created_at
FROM users AS u
WHERE u.role = 'customer'
  AND u.user_id NOT IN (SELECT user_id FROM orders);

-- Q14. Low stock and sold out products (need restocking)
SELECT sku, name, stock_quantity,
       CASE WHEN stock_quantity = 0 THEN 'Sold out' ELSE 'Low stock' END AS stock_status
FROM products
WHERE stock_quantity < 10
ORDER BY stock_quantity;

-- Q15. Orders by status
SELECT status, COUNT(*) AS total_orders, SUM(total_amount) AS amount
FROM orders
GROUP BY status
ORDER BY total_orders DESC;

-- Q16. Payments by method
SELECT method, COUNT(*) AS payments, SUM(amount) AS amount
FROM payments
WHERE status = 'paid'
GROUP BY method
ORDER BY amount DESC;

-- Q17. Customers with more than one saved address (user "has" addresses)
SELECT u.full_name, COUNT(a.address_id) AS saved_addresses
FROM users AS u
JOIN addresses AS a ON a.user_id = u.user_id
GROUP BY u.user_id, u.full_name
HAVING COUNT(a.address_id) > 1;
