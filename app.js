import express from 'express';
import mysql2 from 'mysql2';
import dotenv from 'dotenv';

const PORT = 3006;
const DIRNAME = import.meta.dirname;

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

dotenv.config();
const pool = mysql2.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
}).promise();

async function get_root(req, res) {
    let [jobs] = await pool.execute(`SELECT * FROM jobs WHERE close_date >= CURDATE() ORDER BY post_date DESC, id DESC`);
    res.render('index', {jobs});
}

function get_add_job(req, res) {
    res.sendFile(`${DIRNAME}/views/add-job.html`);
}

async function get_view_job(req, res) {
    const job_id = req.params.job_id;
    let [job] = await pool.execute(`SELECT * FROM jobs WHERE uuid = ?`, [job_id]);
    if (!job?.length) {
        return res.status(400).render("error", { header:"Sorry, that job ID is invalid.", details:"Check the job ID and try again."});
    }
    job = job[0];
    res.render('view-job', { job });
}

// Return whether a checkbox field was checked
function handle_checkbox_field(f) {
    if (f != '0' && f) {
        return 1;
    }
    return 0;
}

async function save_job(req, res) {
    let job = req.body;

    job.is_paid = handle_checkbox_field(job.is_paid);
    job.is_internship = handle_checkbox_field(job.is_internship);
    if (job.type == undefined) {
        job.type = "Not specified";
    }

    try {
        const sql = `INSERT INTO jobs(title, company, location, close_date, trade, internship, type, is_paid, compensation, description, posting_link) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const params = [job.title, job.company, job.location, job.close_date, job.trade, job.is_internship, job.type, job.is_paid, job.compensation, job.description, job.posting_link];
        let [result, fields] = await pool.execute(sql, params);
        // Get the UUID for the new job (passed to confirmation page for future use)
        [result] = await pool.execute(`SELECT * FROM jobs WHERE id = ?`, [result.insertId]);
        job.uuid = result[0].uuid;
        res.render('confirmation', { job });
    } catch (err) {
        res.status(500).render("error", { header:"Sorry, your job couldn't be saved.", details:"Please try again later."})
    }
}

app.get('/', get_root);
app.get('/add-job', get_add_job);
app.get('/view-job/:job_id', get_view_job);
app.post('/submit-job', save_job);

app.listen(PORT, () => {console.log("Server started")});