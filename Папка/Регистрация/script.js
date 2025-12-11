class AuthSystem {
    constructor() {
        this.dbFile = 'database.json';
        this.currentUser = null;
        this.init();
    }

    async init() {
        // Проверяем, существует ли база данных
        try {
            const response = await fetch(this.dbFile);
            if (!response.ok) {
                // Создаем пустую базу данных
                await this.createEmptyDB();
            }
        } catch (error) {
            await this.createEmptyDB();
        }
        
        // Проверяем авторизацию
        this.checkAuth();
    }

    async createEmptyDB() {
        const emptyDB = {
            users: []
        };
        
        // В реальном проекте это делалось бы через сервер
        // Для демонстрации сохраняем в localStorage
        localStorage.setItem('userDB', JSON.stringify(emptyDB));
        console.log('База данных создана');
    }

    async getDB() {
        try {
            // Для локальной демонстрации используем localStorage
            const db = localStorage.getItem('userDB');
            return db ? JSON.parse(db) : { users: [] };
        } catch (error) {
            console.error('Ошибка загрузки базы данных:', error);
            return { users: [] };
        }
    }

    async saveDB(data) {
        try {
            // Для локальной демонстрации используем localStorage
            localStorage.setItem('userDB', JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Ошибка сохранения:', error);
            return false;
        }
    }

    // Хеширование пароля (упрощенный вариант)
    async hashPassword(password) {
        // В реальном проекте используйте библиотеку bcrypt или аналогичную
        // Здесь упрощенный вариант для демонстрации
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    // Регистрация
    async register(username, email, password) {
        if (!username || !email || !password) {
            return { success: false, message: 'Все поля обязательны' };
        }

        const db = await this.getDB();
        
        // Проверка существования пользователя
        const userExists = db.users.some(user => 
            user.username === username || user.email === email
        );
        
        if (userExists) {
            return { success: false, message: 'Пользователь уже существует' };
        }

        // Хешируем пароль
        const hashedPassword = await this.hashPassword(password);
        
        // Создаем нового пользователя
        const newUser = {
            id: Date.now(),
            username,
            email,
            password: hashedPassword,
            createdAt: new Date().toISOString()
        };

        db.users.push(newUser);
        const saved = await this.saveDB(db);

        if (saved) {
            return { 
                success: true, 
                message: 'Регистрация успешна!',
                user: {
                    id: newUser.id,
                    username: newUser.username,
                    email: newUser.email
                }
            };
        } else {
            return { success: false, message: 'Ошибка при сохранении' };
        }
    }

    // Вход
    async login(username, password) {
        if (!username || !password) {
            return { success: false, message: 'Все поля обязательны' };
        }

        const db = await this.getDB();
        const hashedPassword = await this.hashPassword(password);
        
        // Ищем пользователя
        const user = db.users.find(user => 
            (user.username === username || user.email === username) &&
            user.password === hashedPassword
        );

        if (user) {
            // Сохраняем данные пользователя в sessionStorage
            const userData = {
                id: user.id,
                username: user.username,
                email: user.email,
                loggedIn: true
            };
            
            sessionStorage.setItem('currentUser', JSON.stringify(userData));
            this.currentUser = userData;
            
            return { 
                success: true, 
                message: 'Вход выполнен успешно!',
                user: userData
            };
        } else {
            return { success: false, message: 'Неверные данные' };
        }
    }

    // Выход
    logout() {
        sessionStorage.removeItem('currentUser');
        this.currentUser = null;
        window.location.href = 'index.html';
    }

    // Проверка авторизации
    checkAuth() {
        const userData = sessionStorage.getItem('currentUser');
        if (userData) {
            this.currentUser = JSON.parse(userData);
            return this.currentUser;
        }
        return null;
    }

    // Проверка защищенных страниц
    protectPage() {
        if (!this.checkAuth()) {
            window.location.href = 'login.html';
        }
    }
}

// Создаем экземпляр системы авторизации
const auth = new AuthSystem();