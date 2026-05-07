document.addEventListener('DOMContentLoaded', function() {
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!form.checkValidity()) {
                e.preventDefault();
                e.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });

    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 0) {
                if (value.length > 10) value = value.substr(0, 10);
                const match = value.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);
                if (match) {
                    value = `${match[1]}${match[2] ? '-' + match[2] : ''}${match[3] ? '-' + match[3] : ''}`;
                }
            }
            e.target.value = value;
        });
    });

    const salaryAccountInputs = document.querySelectorAll('input[name="salaryAccount"]');
    salaryAccountInputs.forEach(input => {
        input.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 0) {
                if (value.length > 16) value = value.substr(0, 16);
                const match = value.match(/^(\d{0,4})(\d{0,4})(\d{0,4})(\d{0,4})$/);
                if (match) {
                    value = match.slice(1).filter(group => group).join('-');
                }
            }
            e.target.value = value;
        });
    });

    const salaryInputs = document.querySelectorAll('input[name="salary"]');
    salaryInputs.forEach(input => {
        input.addEventListener('input', function(e) {
            let value = e.target.value.replace(/[^\d.]/g, '');
            if (value && !isNaN(value)) {
                const parts = value.split('.');
                parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
                e.target.value = parts.join('.');
            }
        });
    });

    const projectStartDateInputs = document.querySelectorAll('input[name="startDate"]');
    const projectEndDateInputs = document.querySelectorAll('input[name="endDate"]');
    
    projectStartDateInputs.forEach(startInput => {
        startInput.addEventListener('change', function() {
            const endInput = this.form.querySelector('input[name="endDate"]');
            if (endInput) {
                endInput.min = this.value;
            }
        });
    });

    projectEndDateInputs.forEach(endInput => {
        endInput.addEventListener('change', function() {
            const startInput = this.form.querySelector('input[name="startDate"]');
            if (startInput) {
                startInput.max = this.value;
            }
        });
    });

    const sortButtons = document.querySelectorAll('[data-sort]');
    sortButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            const currentSort = new URLSearchParams(window.location.search).get('sort');
            const newSort = this.dataset.sort;
            
            if (currentSort === newSort) {
                window.location.href = window.location.pathname + '?sort=-' + newSort;
            } else {
                window.location.href = window.location.pathname + '?sort=' + newSort;
            }
        });
    });

    const alerts = document.querySelectorAll('.alert:not(.alert-permanent)');
    alerts.forEach(alert => {
        setTimeout(() => {
            alert.style.transition = 'opacity 0.5s ease-out';
            alert.style.opacity = '0';
            setTimeout(() => alert.remove(), 500);
        }, 5000);
    });

    const deleteForms = document.querySelectorAll('form[action*="delete"]');
    deleteForms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!confirm('Ви впевнені, що хочете видалити цей запис?')) {
                e.preventDefault();
            }
        });
    });

    const workExperienceInputs = document.querySelectorAll('input[name="workExperience"]');
    workExperienceInputs.forEach(input => {
        input.addEventListener('input', function(e) {
            const value = parseInt(e.target.value);
            const hireDateInput = this.form.querySelector('input[name="dateOfHire"]');
            const birthDateInput = this.form.querySelector('input[name="dateOfBirth"]');
            
            if (hireDateInput && birthDateInput) {
                const hireDate = new Date(hireDateInput.value);
                const birthDate = new Date(birthDateInput.value);
                
                if (!isNaN(hireDate.getTime()) && !isNaN(birthDate.getTime())) {
                    const age = Math.floor((hireDate - birthDate) / (365.25 * 24 * 60 * 60 * 1000));
                    const maxPossibleExperience = age - 18; 
                    
                    if (value > maxPossibleExperience) {
                        input.setCustomValidity(`Стаж роботи не може перевищувати ${maxPossibleExperience} років, враховуючи вік співробітника`);
                    } else {
                        input.setCustomValidity('');
                    }
                }
            }
        });
    });
});