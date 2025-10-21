# Messaging App Backend POC

A simple real-time messaging application backend built with Node.js, Express, Socket.IO, and MongoDB.

## Features

- **Real-time messaging** using Socket.IO
- **User authentication** with JWT tokens
- **User management** (register, login, logout)
- **Message history** and conversation management
- **Online/offline status** tracking
- **Typing indicators**
- **Message read status**
- **RESTful API** for client integration

## Tech Stack

- **Backend**: Node.js, Express.js
- **Real-time**: Socket.IO
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Security**: bcryptjs for password hashing

## Project Structure

```
src/
├── config/
│   └── database.js          # MongoDB connection
├── middleware/
│   ├── auth.js             # JWT authentication middleware
│   └── validation.js       # Request validation middleware
├── models/
│   ├── User.js             # User model
│   └── Message.js          # Message model
├── routes/
│   ├── auth.js             # Authentication routes
│   ├── users.js            # User management routes
│   └── messages.js         # Message routes
├── socket/
│   └── socketHandler.js    # Socket.IO event handlers
└── server.js               # Main server file
```

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd messaging-app-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/messaging-app
   JWT_SECRET=your-secret-key-here
   NODE_ENV=development
   CLIENT_URL=http://localhost:3001
   ```

4. **Start MongoDB**
   Make sure MongoDB is running on your system.

5. **Run the application**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users` - Get all users (requires authentication)
- `GET /api/users/profile` - Get current user profile
- `GET /api/users/search?q=query` - Search users

### Messages
- `GET /api/messages/:userId` - Get messages with a specific user
- `GET /api/messages/unread/count` - Get unread message count
- `PUT /api/messages/:userId/read` - Mark messages as read
- `GET /api/messages/conversations/recent` - Get recent conversations

## Socket.IO Events

### Client to Server
- `send_message` - Send a message
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator
- `mark_messages_read` - Mark messages as read

### Server to Client
- `new_message` - New message received
- `message_sent` - Message sent confirmation
- `user_online` - User came online
- `user_offline` - User went offline
- `typing_start` - Someone started typing
- `typing_stop` - Someone stopped typing
- `messages_read` - Messages were read by recipient
- `online_users` - List of online users

## Client Example

A simple HTML client example is provided in the `client-example/` directory. To use it:

1. Start the server
2. Open `client-example/index.html` in a web browser
3. Register or login to start messaging

## Database Models

### User Model
```javascript
{
  username: String (required, unique)
  email: String (required, unique)
  password: String (required, hashed)
  isOnline: Boolean (default: false)
  lastSeen: Date
  createdAt: Date
  updatedAt: Date
}
```

### Message Model
```javascript
{
  sender: ObjectId (ref: User)
  receiver: ObjectId (ref: User)
  content: String (required)
  messageType: String (enum: 'text', 'image', 'file')
  isRead: Boolean (default: false)
  readAt: Date
  createdAt: Date
  updatedAt: Date
}
```

## Security Features

- Password hashing with bcryptjs
- JWT token authentication
- Input validation with Joi
- CORS configuration
- Error handling middleware

## Development

### Running in Development Mode
```bash
npm run dev
```

This will start the server with nodemon for auto-restart on file changes.

### Environment Variables
- `PORT` - Server port (default: 3000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `NODE_ENV` - Environment (development/production)
- `CLIENT_URL` - Allowed client URL for CORS

## Testing the API

You can test the API using tools like Postman or curl:

```bash
# Register a user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the ISC License.
