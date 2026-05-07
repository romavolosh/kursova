const express = require('express');
const router = express.Router();
const Employee = require('../models/employee');
const Department = require('../models/department');

router.get('/', async (req, res) => {
    try {
        const { sort } = req.query;
        let sortQuery = {};

        if (sort) {
            const isDescending = sort.startsWith('-');
            const sortField = isDescending ? sort.substring(1) : sort;
            const sortDirection = isDescending ? -1 : 1;

            switch (sortField) {
                case 'firstName':
                case 'lastName':
                case 'salary':
                case 'department':
                case 'position':
                case 'workExperience':
                    sortQuery[sortField] = sortDirection;
                    break;
                default:
                    sortQuery = { lastName: 1 };
            }
        } else {
            sortQuery = { lastName: 1 };
        }

        const employees = await Employee.find()
            .populate('department', 'name')
            .sort(sortQuery);
        res.render('employees/index', {
            employees,
            messages: req.flash(),
            currentSort: sort || 'lastName'
        });
    } catch (error) {
        req.flash('error', 'Помилка завантаження списку співробітників');
        res.redirect('/');
    }
});

router.get('/positions/attractive', async (req, res) => {
    try {
        const attractivePositions = await Employee.findTopAttractivePositions();
        res.render('employees/positions-attractive', { 
            positions: attractivePositions,
            title: 'Топ 5 привабливих посад'
        });
    } catch (err) {
        req.flash('error', 'Помилка при отриманні списку привабливих посад');
        res.redirect('/employees');
    }
});

router.get('/positions/:position/most-profitable', async (req, res) => {
    try {
        const employee = await Employee.findMostProfitableInPosition(req.params.position);
        res.render('employees/most-profitable', { 
            employee: employee[0],
            position: req.params.position,
            title: 'Найприбутковіший працівник'
        });
    } catch (err) {
        req.flash('error', 'Помилка при пошуку найприбутковішого працівника');
        res.redirect('/employees');
    }
});

router.get('/new', async (req, res) => {
    try {
        const departments = await Department.find().sort('name');
        res.render('employees/new', { departments, messages: req.flash() });
    } catch (error) {
        req.flash('error', 'Помилка при завантаженні форми');
        res.redirect('/employees');
    }
});

router.post('/', async (req, res) => {
    try {
        const employee = new Employee(req.body);
        await employee.save();
        req.flash('success', 'Співробітника успішно додано');
        res.redirect('/employees');
    } catch (error) {
        console.error('Error creating employee:', error);
        if (error.code === 11000) {
            req.flash('error', 'Співробітник з таким email вже існує');
        } else {
            req.flash('error', 'Помилка при створенні співробітника');
        }
        res.redirect('/employees/new');
    }
});

router.get('/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate('department', 'name');
        
        if (!employee) {
            req.flash('error', 'Співробітника не знайдено');
            return res.redirect('/employees');
        }

        if (employee.projects) {
            employee.projects.sort((a, b) => b.startDate - a.startDate);
        }

        res.render('employees/show', { employee, messages: req.flash() });
    } catch (error) {
        req.flash('error', 'Помилка завантаження даних співробітника');
        res.redirect('/employees');
    }
});

router.get('/:id/edit', async (req, res) => {
    try {
        const [employee, departments] = await Promise.all([
            Employee.findById(req.params.id),
            Department.find().sort('name')
        ]);

        if (!employee) {
            req.flash('error', 'Співробітника не знайдено');
            return res.redirect('/employees');
        }

        res.render('employees/edit', { employee, departments, messages: req.flash() });
    } catch (error) {
        req.flash('error', 'Помилка завантаження форми редагування');
        res.redirect('/employees');
    }
});

router.put('/:id', async (req, res) => {
    try {
        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        req.flash('success', 'Дані співробітника оновлено');
        res.redirect(`/employees/${employee._id}`);
    } catch (error) {
        console.error('Error updating employee:', error);
        if (error.code === 11000) {
            req.flash('error', 'Співробітник з таким email вже існує');
        } else {
            req.flash('error', 'Помилка при оновленні даних співробітника');
        }
        res.redirect(`/employees/${req.params.id}/edit`);
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await Employee.findByIdAndDelete(req.params.id);
        req.flash('success', 'Співробітника видалено');
        res.redirect('/employees');
    } catch (error) {
        req.flash('error', 'Помилка при видаленні співробітника');
        res.redirect('/employees');
    }
});

router.post('/:id/projects', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            req.flash('error', 'Співробітника не знайдено');
            return res.redirect('/employees');
        }

        const startDate = new Date(req.body.startDate);
        const endDate = req.body.endDate ? new Date(req.body.endDate) : null;
        
        if (endDate && startDate > endDate) {
            req.flash('error', 'Дата початку проекту не може бути пізніше дати завершення');
            return res.redirect(`/employees/${req.params.id}`);
        }

        employee.projects.push(req.body);
        await employee.save();
        req.flash('success', 'Проект додано');
        res.redirect(`/employees/${req.params.id}`);
    } catch (error) {
        console.error('Error adding project:', error);
        req.flash('error', 'Помилка при додаванні проекту');
        res.redirect(`/employees/${req.params.id}`);
    }
});

router.delete('/:id/projects/:projectId', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            req.flash('error', 'Співробітника не знайдено');
            return res.redirect('/employees');
        }

        const project = employee.projects.id(req.params.projectId);
        if (!project) {
            req.flash('error', 'Проект не знайдено');
            return res.redirect(`/employees/${req.params.id}`);
        }

        project.remove();
        await employee.save();
        req.flash('success', 'Проект видалено');
        res.redirect(`/employees/${req.params.id}`);
    } catch (error) {
        console.error('Error removing project:', error);
        req.flash('error', 'Помилка при видаленні проекту');
        res.redirect(`/employees/${req.params.id}`);
    }
});

router.patch('/:id/position', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        
        if (req.body.position) {
            employee.position = req.body.position;
            await employee.save();
        }
        
        res.redirect(`/employees/${employee._id}`);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

router.get('/search/global', async (req, res) => {
    try {
        const { keyword } = req.query;
        
        if (!keyword) {
            return res.render('employees/search/global', { 
                results: { employees: [], projects: [], departments: [] },
                keyword: '',
                title: 'Загальний пошук'
            });
        }

        if (keyword.length < 2) {
            req.flash('error', 'Введіть мінімум 2 символи для пошуку');
            return res.redirect('back');
        }

        const results = await Employee.globalSearch(keyword);
        res.render('employees/search/global', { 
            results,
            keyword,
            title: 'Результати пошуку'
        });
    } catch (error) {
        console.error('Search error:', error);
        req.flash('error', 'Помилка при виконанні пошуку');
        res.redirect('/employees');
    }
});

router.get('/search/advanced', async (req, res) => {
    try {
        const departments = await Department.find().sort('name');
        const criteria = {};

        Object.assign(criteria, req.query);

        const hasSearchCriteria = Object.keys(req.query).length > 0;
        let employees = [];

        if (hasSearchCriteria) {
            employees = await Employee.advancedSearch(criteria);
        }

        res.render('employees/search/advanced', { 
            departments,
            employees,
            criteria,
            title: 'Розширений пошук'
        });
    } catch (error) {
        console.error('Advanced search error:', error);
        req.flash('error', 'Помилка при виконанні розширеного пошуку');
        res.redirect('/employees');
    }
});

router.get('/search/employees', async (req, res) => {
    try {
        const { keyword } = req.query;
        let employees = [];
        
        if (keyword) {
            if (keyword.length < 2) {
                req.flash('error', 'Введіть мінімум 2 символи для пошуку');
                return res.redirect('back');
            }
            employees = await Employee.searchEmployees(keyword);
        }

        res.render('employees/search/employees', { 
            employees,
            keyword,
            title: 'Пошук співробітників'
        });
    } catch (error) {
        console.error('Employees search error:', error);
        req.flash('error', 'Помилка при пошуку співробітників');
        res.redirect('/employees');
    }
});

router.get('/search/projects', async (req, res) => {
    try {
        const { keyword } = req.query;
        let projects = [];
        
        if (keyword) {
            if (keyword.length < 2) {
                req.flash('error', 'Введіть мінімум 2 символи для пошуку');
                return res.redirect('back');
            }
            projects = await Employee.searchProjects(keyword);
        }

        res.render('employees/search/projects', { 
            projects,
            keyword,
            title: 'Пошук проектів'
        });
    } catch (error) {
        console.error('Projects search error:', error);
        req.flash('error', 'Помилка при пошуку проектів');
        res.redirect('/employees');
    }
});

module.exports = router;