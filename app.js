const express = require('express');
const mongoose = require('mongoose');
const expressLayouts = require('express-ejs-layouts');
const methodOverride = require('method-override');
const flash = require('connect-flash');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');
const app = express();

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
    } catch (err) {
        console.error('MongoDB connection error:', err);
        console.log('Retrying in 5 seconds...');
        setTimeout(connectDB, 5000);
    }
};

connectDB();

mongoose.connection.on('disconnected', () => {
    console.log('MongoDB disconnected! Attempting to reconnect...');
    connectDB();
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set("layout extractScripts", true);
app.set("layout extractStyles", true);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000 
    }
}));

app.use(flash());

app.use((req, res, next) => {
    res.locals.messages = req.flash();
    res.locals.currentPath = req.path;
    next();
});

app.use((err, req, res, next) => {
    if (err.name === 'RegExpError' || err.message.includes('Regular expression')) {
        console.error('Search error:', err);
        req.flash('error', 'Некоректний пошуковий запит. Будь ласка, спробуйте інший текст.');
        return res.redirect('back');
    }
    next(err);
});

const employeeRoutes = require('./routes/employees');
const departmentRoutes = require('./routes/departments');

app.use('/employees', employeeRoutes);
app.use('/departments', departmentRoutes);

app.get('/', (req, res) => {
    res.redirect('/employees');
});

app.use((req, res) => {
    res.status(404).render('error', {
        message: 'Сторінку не знайдено',
        error: {}
    });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});