// Expense Tracker Application

class ExpenseTracker {
    constructor() {
        this.expenses = this.loadExpenses();
        this.form = document.getElementById('expenseForm');
        this.expensesContainer = document.getElementById('expensesContainer');
        this.totalAmountElement = document.getElementById('totalAmount');
        this.totalIncomeElement = document.getElementById('totalIncome');
        this.totalExpenseElement = document.getElementById('totalExpense');
        this.themeToggle = document.getElementById('themeToggle');
        this.themeText = this.themeToggle?.querySelector('.theme-text') || null;
        this.themeIcon = this.themeToggle?.querySelector('.theme-icon') || null;
        this.modal = document.getElementById('expenseModal');
        this.openModalButton = document.getElementById('openExpenseModal');
        this.closeModalButton = document.getElementById('closeExpenseModal');
        this.modalOverlay = this.modal ? this.modal.querySelector('.modal-overlay') : null;
        this.handleEscapeKey = (event) => {
            if (event.key === 'Escape' && this.modal?.classList.contains('is-open')) {
                this.closeModal();
            }
        };
        
        this.init();
    }
    
    init() {
        // Set today's date as default
        document.getElementById('date').valueAsDate = new Date();
        
        // Add form submit event listener
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Initialize dark mode
        this.initDarkMode();
        this.initModal();
        
        // Render existing expenses
        this.renderExpenses();
        this.updateTotal();
    }
    
    initDarkMode() {
        const isDarkMode = localStorage.getItem('darkMode') === 'true';
        if (isDarkMode) {
            document.body.classList.add('dark-mode');
        }
        this.updateThemeToggleLabel(isDarkMode);
        
        this.themeToggle.addEventListener('click', () => this.toggleDarkMode());
    }
    
    toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');
        localStorage.setItem('darkMode', isDarkMode);
        this.updateThemeToggleLabel(isDarkMode);
    }

    updateThemeToggleLabel(isDarkMode) {
        if (!this.themeToggle) {
            return;
        }

        const lightLabel = '☀️ Light Mode';
        const darkLabel = '🌙 Dark Mode';
        if (this.themeText) {
            this.themeText.textContent = isDarkMode ? lightLabel : darkLabel;
        } else {
            this.themeToggle.textContent = isDarkMode ? lightLabel : darkLabel;
        }

        if (this.themeIcon) {
            const icon = isDarkMode ? this.themeIcon.dataset.light : this.themeIcon.dataset.dark;
            this.themeIcon.textContent = icon || (isDarkMode ? '☀️' : '🌙');
        }
    }

    initModal() {
        if (!this.modal) {
            return;
        }

        this.openModalButton?.addEventListener('click', () => this.openModal());
        this.closeModalButton?.addEventListener('click', () => this.closeModal());

        this.modal.addEventListener('click', (event) => {
            if (event.target === this.modalOverlay || event.target.dataset.close === 'true') {
                this.closeModal();
            }
        });

        document.addEventListener('keydown', this.handleEscapeKey);
    }

    openModal() {
        if (!this.modal) {
            return;
        }

        this.modal.classList.add('is-open');
        this.modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        const descriptionInput = document.getElementById('description');
        if (descriptionInput) {
            descriptionInput.focus();
        }
        const dateInput = document.getElementById('date');
        if (dateInput && !dateInput.value) {
            dateInput.valueAsDate = new Date();
        }
    }

    closeModal() {
        if (!this.modal) {
            return;
        }

        this.modal.classList.remove('is-open');
        this.modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
        this.openModalButton?.focus();
    }
    
    handleSubmit(e) {
        e.preventDefault();
        
        const description = document.getElementById('description').value.trim();
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value.trim();
        const date = document.getElementById('date').value;
        const type = document.getElementById('type').value;
        
        if (!description || !amount || !category || !date || !type) {
            alert('Please fill in all fields');
            return;
        }
        
        const expense = {
            id: Date.now(),
            description,
            amount,
            category,
            date,
            type // 'credit' or 'debit'
        };
        
        this.addExpense(expense);
        this.form.reset();
        document.getElementById('date').valueAsDate = new Date();
        document.getElementById('type').value = 'debit'; // Reset to default
        if (this.modal?.classList.contains('is-open')) {
            this.closeModal();
        }
    }
    
    addExpense(expense) {
        this.expenses.push(expense);
        this.saveExpenses();
        this.renderExpenses();
        this.updateTotal();
    }
    
    deleteExpense(id) {
        this.expenses = this.expenses.filter(expense => expense.id !== id);
        this.saveExpenses();
        this.renderExpenses();
        this.updateTotal();
    }
    
    renderExpenses() {
        if (this.expenses.length === 0) {
            this.expensesContainer.innerHTML = '<p class="no-expenses">No expenses added yet.</p>';
            return;
        }
        
        // Sort expenses by date (newest first)
        const sortedExpenses = [...this.expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
        
        this.expensesContainer.innerHTML = sortedExpenses.map(expense => {
            // Handle backward compatibility - default to 'debit' if type is missing
            const expenseType = expense.type || 'debit';
            const isCredit = expenseType === 'credit';
            const typeClass = isCredit ? 'credit' : 'debit';
            const typeLabel = isCredit ? 'Credit' : 'Debit';
            
            return `
            <div class="expense-item">
                <div class="expense-info">
                    <div class="expense-description">${this.escapeHtml(expense.description)}</div>
                    <div class="expense-details">
                        <span class="expense-type ${typeClass}">${typeLabel}</span>
                        <span class="expense-category">${this.escapeHtml(expense.category)}</span>
                        <span class="expense-date">${this.formatDate(expense.date)}</span>
                    </div>
                </div>
                <div class="expense-amount ${typeClass}">${isCredit ? '+' : '-'}$${expense.amount.toFixed(2)}</div>
                <button class="delete-btn" onclick="expenseTracker.deleteExpense(${expense.id})">Delete</button>
            </div>
        `;
        }).join('');
    }
    
    updateTotal() {
        let totalIncome = 0;
        let totalExpense = 0;
        
        this.expenses.forEach(expense => {
            // Handle backward compatibility - default to 'debit' if type is missing
            const expenseType = expense.type || 'debit';
            if (expenseType === 'credit') {
                totalIncome += expense.amount;
            } else {
                totalExpense += expense.amount;
            }
        });
        
        const balance = totalIncome - totalExpense;
        
        this.totalAmountElement.textContent = balance.toFixed(2);
        this.totalIncomeElement.textContent = totalIncome.toFixed(2);
        this.totalExpenseElement.textContent = totalExpense.toFixed(2);
        
        // Update balance color based on positive/negative
        const balanceElement = this.totalAmountElement.parentElement;
        balanceElement.classList.remove('positive', 'negative');
        if (balance >= 0) {
            balanceElement.classList.add('positive');
        } else {
            balanceElement.classList.add('negative');
        }
    }
    
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    saveExpenses() {
        localStorage.setItem('expenses', JSON.stringify(this.expenses));
    }
    
    loadExpenses() {
        const saved = localStorage.getItem('expenses');
        return saved ? JSON.parse(saved) : [];
    }
}

// Initialize the expense tracker when the page loads
let expenseTracker;
document.addEventListener('DOMContentLoaded', () => {
    expenseTracker = new ExpenseTracker();
});