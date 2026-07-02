const jwt = require('jsonwebtoken');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const userId = 'user_fcai_dean';
const secret = process.env.JWT_ACCESS_TOKEN_SECRET || 'dev-access-secret-change-in-production';

// Generate a valid JWT access token
const token = jwt.sign(
  {
    userId,
    email: 'dean@fcai.edu.eg',
  },
  secret,
  { expiresIn: '1h' }
);

console.log(`Generated Token: ${token}`);

async function testApi() {
  try {
    const response = await axios.get('http://localhost:3000/api/v1/ai/sessions', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    console.log('Status:', response.status);
    console.log('Data:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    if (error.response) {
      console.error('Error Status:', error.response.status);
      console.error('Error Data:', error.response.data);
    } else {
      console.error('Network Error:', error.message);
    }
  }
}

testApi();
