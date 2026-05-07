const errorHandler = (err, req, res, next) => {
    console.error('Error:', err.message);
    console.error('Stack:', err.stack);

    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map(error => error.message);
        req.flash('error', messages.join(', '));
        return res.redirect('back');
    }

    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        req.flash('error', 'Запис не знайдено');
        return res.redirect('/employees');
    }

    if (err.code === 11000) {
        req.flash('error', 'Такий email вже використовується');
        return res.redirect('back');
    }

    if (err.name === 'RegExpError' || err.message.includes('Regular expression')) {
        req.flash('error', 'Некоректний пошуковий запит. Спробуйте інший текст для пошуку.');
        return res.redirect('back');
    }

    req.flash('error', 'Помилка сервера. Спробуйте ще раз.');
    res.status(500).render('error', {
        message: 'Помилка сервера',
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
};

module.exports = errorHandler;