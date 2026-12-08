import express from 'express';
import mysql2 from 'mysql2';
import dotenv from 'dotenv';
import session from 'express-session';

const PORT = 3006;
const DIRNAME = import.meta.dirname;

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

dotenv.config();

// Store whether current user has logged in
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

// Prevent caching of protected pages and require an authenticated session.
function requireLogin(req, res, next) {
    res.set('Cache-Control', 'no-store');

    if (req.session.loggedIn === true) {
        next();
    } else {
        res.redirect('/login');
    }
}

const pool = mysql2.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
}).promise();

// Fetch list of available jobs and render index.ejs
// Load current jobs and the trade options for the home-page filter.
async function get_root(req, res) {
    try {
        const [jobs] = await pool.execute(
            'SELECT * FROM jobs WHERE close_date >= CURDATE() ORDER BY post_date DESC, id DESC'
        );

        const [trades] = await pool.execute(
            'SELECT name FROM trades ORDER BY name'
        );

        res.render('index', {
            jobs,
            trades,
            loggedIn: req.session.loggedIn
        });
    } catch (err) {
        res.status(500).render('error', {
            header: 'Sorry, this page is currently unavailable.',
            details: 'Please try again later.'
        });
    }
}

function get_add_job(req, res) {
    res.render('add-job', { loggedIn:req.session.loggedIn });
}

async function get_view_job(req, res) {
    try {
        const job_id = req.params.job_id;
        let [job] = await pool.execute(`SELECT * FROM jobs WHERE uuid = ?`, [job_id]);
        if (!job?.length) {
            return res.status(400).render("error", { header:"Sorry, that job ID is invalid.", details:"Check the job ID and try again."});
        }
        job = job[0];
        res.render('view-job', { job, loggedIn:req.session.loggedIn });
    } catch (err) {
        res.status(500).render("error", { header:"Sorry, we couldn't look up your job.", details:"Please try again later."});
    }
}

// Return whether a checkbox field was checked
function handle_checkbox_field(f) {
    if (f != '0' && f) {
        return 1;
    }
    return 0;
}

// Save a job submitted via the add_job form
async function save_job(req, res) {
    let job = req.body;

    job.is_paid = handle_checkbox_field(job.is_paid);
    job.is_internship = handle_checkbox_field(job.is_internship);
    if (job.type == undefined) {
        job.type = "Not specified";
    }

    // Basic checks to prevent form spoofing (required fields must be filled in, can't contain more than 1024 characters)
    // Any excessively large optional field will cause the INSERT to fail anyways
    let fields_to_validate = [job.title, job.company, job.location, job.close_date, job.trade];
    for (const field of fields_to_validate) {
        if (field != undefined) {
            if (field.length < 1024) {
                continue;
            }
        }
        res.status(400).send("<p>Your form contains errors. Please fix them and re-submit.</p>");
    }

    try {
        const sql = `INSERT INTO jobs(title, company, location, close_date, trade, internship, type, is_paid, compensation, description, posting_link) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const params = [job.title, job.company, job.location, job.close_date, job.trade, job.is_internship, job.type, job.is_paid, job.compensation, job.description, job.posting_link];
        let [result, fields] = await pool.execute(sql, params);
        // Get the UUID for the new job (passed to confirmation page for future use)
        [result] = await pool.execute(`SELECT * FROM jobs WHERE id = ?`, [result.insertId]);
        // Keep confirmation tied to the listing saved in this admin session.
        req.session.confirmJobUuid = result[0].uuid;

        req.session.save(function(err) {
            if (err) {
                return res.status(500).render('error', {
                    header: 'Your job was saved, but confirmation is unavailable.',
                    details: 'Check All Jobs before submitting again.'
                });
            }

            res.redirect('/confirm');
        });
    } catch (err) {
        res.status(500).render("error", { header:"Sorry, your job couldn't be saved.", details:"Please try again later."});
    }
}

// Reload the saved record so refreshing confirmation cannot submit it again.
async function get_confirm(req, res) {
    if (!req.session.confirmJobUuid) {
        return res.redirect('/add-job');
    }

    try {
        const [jobs] = await pool.execute(
            'SELECT * FROM jobs WHERE uuid = ?',
            [req.session.confirmJobUuid]
        );

        if (jobs.length === 0) {
            return res.status(404).render('error', {
                header: 'Listing not found.',
                details: 'The listing for this confirmation is unavailable.'
            });
        }

        const job = jobs[0];
        // The confirmation template uses the form's internship field name.
        job.is_internship = job.internship;

        res.render('confirmation', {
            job,
            loggedIn: req.session.loggedIn
        });
    } catch (err) {
        res.status(500).render('error', {
            header: 'Confirmation is currently unavailable.',
            details: 'Please check All Jobs before submitting again.'
        });
    }
}

// Display the login form
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Check the submitted credentials.
app.post('/login', (req, res) => {
    const username = req.body.username;
    const password = req.body.password;

    if (process.env.ADMIN_USER && process.env.ADMIN_PASSWORD && username === process.env.ADMIN_USER && password === process.env.ADMIN_PASSWORD) {
        req.session.loggedIn = true;
        res.redirect('/add-job');
    } else {
        res.render('login', {
            error: 'Invalid credentials.'
        });
    }
});

// Destroy the user's session and redirect them to the home page
app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});

app.get('/', get_root);
app.get('/add-job', requireLogin, get_add_job);
app.get('/confirm', requireLogin, get_confirm);
app.get('/view-job/:job_id', get_view_job);
app.post('/submit-job', requireLogin, save_job);

app.listen(PORT, () => {console.log("Server started")});
