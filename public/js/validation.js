function formSubmit(event) {
    try {
        let title = document.getElementById('title').value.trim();
        let company = document.getElementById('company').value.trim();
        let location = document.getElementById('location').value.trim();
        let current_date = new Date();
        let entered_date = (document.getElementById('close_date').value)
        let close_date = !(document.getElementById('close_date').value) && (document.getElementById('close_date').valueAsDate < current_date);
        let trade = document.getElementById('trade').value;
        trade = ! (trade == "Select a trade...");
        let internship = document.querySelector('#internship-selection > div > input:checked');

        let errorElement = document.getElementById('err');
        let validationConditions = [title, company, location, entered_date, close_date, trade, internship];
        let errorMessages = ["Please enter a job title.", "Please enter a company name.", "Please enter a location.", "Please enter an expiration date.", "Please enter an expiration date in the future.", "Please choose an applicable trade.", "Please indicate whether this position is an internship."];
        errorElement.innerHTML = "";
        for (let i = 0; i < validationConditions.length; i++) {
            if (!validationConditions[i]) {
                event.preventDefault();
                errorElement.innerHTML += errorMessages[i] + "<br>";
            }
        }
        let postingLinkValue = document.getElementById('posting_link').value.trim();
        document.getElementById('posting_link').value = postingLinkValue.replace("https://", "").replace("http://", "");
    } catch (err) {
        console.log(err);
        event.preventDefault();
    }
}

document.getElementById('add-job-form').addEventListener("submit", formSubmit);
