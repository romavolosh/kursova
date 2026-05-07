const express = require('express');
const router = express.Router();
const Department = require('../models/department');
const Employee = require('../models/employee');

router.get('/', async (req, res) => {
    try {
        const departments = await Department.find()
            .populate('manager', 'firstName lastName')
            .populate('employeeCount');
        
        res.render('departments/index', { departments });
    } catch (error) {
        req.flash('error', 'Помилка при завантаженні списку підрозділів');
        res.redirect('/');
    }
});

router.get('/new', async (req, res) => {
    try {
        const employees = await Employee.find().sort('lastName');
        res.render('departments/new', { employees });
    } catch (error) {
        req.flash('error', 'Помилка при завантаженні форми');
        res.redirect('/departments');
    }
});

router.post('/', async (req, res) => {
    try {
        const department = new Department(req.body);
        await department.save();
        req.flash('success', 'Підрозділ успішно створено');
        res.redirect('/departments');
    } catch (error) {
        if (error.code === 11000) {
            req.flash('error', 'Підрозділ з такою назвою вже існує');
        } else {
            req.flash('error', 'Помилка при створенні підрозділу');
        }
        res.redirect('/departments/new');
    }
});

router.get('/:id', async (req, res) => {
    try {
        const sort = req.query.sort || 'position';
        let sortQuery = {};

        switch (sort) {
            case 'position':
                sortQuery = { position: 1 };
                break;
            case 'projectValue':
                break;
            default:
                sortQuery = { position: 1 };
        }

        const department = await Department.findById(req.params.id)
            .populate('manager', 'firstName lastName position');

        if (!department) {
            req.flash('error', 'Підрозділ не знайдено');
            return res.redirect('/departments');
        }

        let employees = await Employee.find({ department: department._id })
            .sort(sortQuery);

        if (sort === 'projectValue') {
            employees = employees.map(emp => {
                const totalProjectValue = emp.projects?.reduce((sum, project) => 
                    sum + (project.budget || 0), 0) || 0;
                return {
                    ...emp.toObject(),
                    totalProjectValue
                };
            }).sort((a, b) => b.totalProjectValue - a.totalProjectValue);
        }

        res.render('departments/show', { 
            department, 
            employees,
            currentSort: sort
        });
    } catch (error) {
        req.flash('error', 'Помилка при завантаженні даних підрозділу');
        res.redirect('/departments');
    }
});

router.get('/:id/edit', async (req, res) => {
    try {
        const [department, employees] = await Promise.all([
            Department.findById(req.params.id),
            Employee.find().sort('lastName')
        ]);

        if (!department) {
            req.flash('error', 'Підрозділ не знайдено');
            return res.redirect('/departments');
        }

        res.render('departments/edit', { department, employees });
    } catch (error) {
        req.flash('error', 'Помилка при завантаженні форми редагування');
        res.redirect('/departments');
    }
});

router.put('/:id', async (req, res) => {
    try {
        const department = await Department.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        req.flash('success', 'Дані підрозділу оновлено');
        res.redirect(`/departments/${department._id}`);
    } catch (error) {
        if (error.code === 11000) {
            req.flash('error', 'Підрозділ з такою назвою вже існує');
        } else {
            req.flash('error', 'Помилка при оновленні даних підрозділу');
        }
        res.redirect(`/departments/${req.params.id}/edit`);
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const department = await Department.findById(req.params.id);
        if (!department) {
            req.flash('error', 'Підрозділ не знайдено');
            return res.redirect('/departments');
        }

        const employeeCount = await Employee.countDocuments({ department: department._id });
        if (employeeCount > 0) {
            req.flash('error', 'Неможливо видалити підрозділ, в якому є співробітники');
            return res.redirect(`/departments/${department._id}`);
        }

        await department.remove();
        req.flash('success', 'Підрозділ видалено');
        res.redirect('/departments');
    } catch (error) {
        req.flash('error', 'Помилка при видаленні підрозділу');
        res.redirect('/departments');
    }
});

router.get('/search', async (req, res) => {
    try {
        const { keyword } = req.query;
        let departments = [];

        if (keyword) {
            departments = await Department.find({
                $or: [
                    { name: { $regex: keyword, $options: 'i' } },
                    { description: { $regex: keyword, $options: 'i' } }
                ]
            });

            if (departments.length === 1) {
                return res.redirect(`/departments/${departments[0]._id}`);
            }
        }

        res.render('departments/search', { 
            departments,
            keyword,
            title: 'Пошук підрозділів',
            messages: req.flash()
        });
    } catch (error) {
        req.flash('error', 'Помилка при пошуку підрозділів');
        res.redirect('/departments');
    }
});

module.exports = router;