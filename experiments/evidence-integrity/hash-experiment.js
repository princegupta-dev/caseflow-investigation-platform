const { createHash } = require('node:crypto');

function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

const original = 'Transaction amount: 1000';
const modified = 'Transaction amount: 1001';

console.log('Original:', sha256(original));
console.log('Modified:', sha256(modified));

console.log('Integrity valid:', sha256(original) === sha256(modified));
