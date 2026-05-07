const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Employee = require('../../models/employee');
const Department = require('../../models/department');

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await Employee.deleteMany({});
    await Department.deleteMany({});
});

describe('Employee Model Tests', () => {
    test('should create an employee with valid data', async () => {
        const department = new Department({
            name: 'IT Department',
            description: 'Information Technology'
        });
        await department.save();

        const employeeData = {
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@example.com',
            phoneNumber: '+380991234567',
            position: 'Developer',
            salary: 50000,
            department: department._id,
            dateOfBirth: new Date('1990-01-01'),
            dateOfHire: new Date('2020-01-01'),
            workExperience: 5,
            workHours: 40,
            salaryAccount: 'UA123456789'
        };

        const employee = new Employee(employeeData);
        const savedEmployee = await employee.save();

        expect(savedEmployee._id).toBeDefined();
        expect(savedEmployee.email).toBe(employeeData.email);
    });

    test('should fail to create employee without required fields', async () => {
        const employee = new Employee({
            firstName: 'John'
        });

        let error;
        try {
            await employee.save();
        } catch (err) {
            error = err;
        }

        expect(error).toBeDefined();
        expect(error.errors.lastName).toBeDefined();
        expect(error.errors.email).toBeDefined();
    });

    test('should find employees by search criteria', async () => {
        const department = await Department.create({
            name: 'IT Department',
            description: 'Information Technology'
        });

        await Employee.create([
            {
                firstName: 'John',
                lastName: 'Doe',
                email: 'john@example.com',
                phoneNumber: '+380991234567',
                position: 'Developer',
                salary: 50000,
                department: department._id,
                dateOfBirth: new Date('1990-01-01'),
                dateOfHire: new Date('2020-01-01'),
                workExperience: 5,
                workHours: 40,
                salaryAccount: 'UA123456789'
            },
            {
                firstName: 'Jane',
                lastName: 'Smith',
                email: 'jane@example.com',
                phoneNumber: '+380997654321',
                position: 'Designer',
                salary: 45000,
                department: department._id,
                dateOfBirth: new Date('1992-01-01'),
                dateOfHire: new Date('2021-01-01'),
                workExperience: 3,
                workHours: 40,
                salaryAccount: 'UA987654321'
            }
        ]);

        const searchResults = await Employee.searchEmployees('John');
        expect(searchResults).toHaveLength(1);
        expect(searchResults[0].firstName).toBe('John');
    });

    test('should calculate virtual fullName field', async () => {
        const department = await Department.create({
            name: 'IT Department'
        });

        const employee = await Employee.create({
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
            phoneNumber: '+380991234567',
            position: 'Developer',
            salary: 50000,
            department: department._id,
            dateOfBirth: new Date('1990-01-01'),
            dateOfHire: new Date('2020-01-01'),
            workExperience: 5,
            workHours: 40,
            salaryAccount: 'UA123456789'
        });

        expect(employee.fullName).toBe('Doe John');
    });
});
