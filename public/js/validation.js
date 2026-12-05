function formSubmit(event) {
    try {
        // Get values from required fields (will evaluate to false if blank)
        let title = document.getElementById('title').value.trim();
        let company = document.getElementById('company').value.trim();
        let location = document.getElementById('location').value.trim();
        let current_date = new Date();
        let entered_date = (document.getElementById('close_date').value)
        // Is the expiration date in the future?
        let close_date = !(document.getElementById('close_date').valueAsDate < current_date);
        // Is a trade selected?
        let trade = document.getElementById('trade').value;
        trade = ! (trade == "Select a trade...");
        // Is a radio button selected?
        let internship = document.querySelector('#internship-selection > div > input:checked');

        let errorElement = document.getElementById('err');

        let validationConditions = [title, company, location, entered_date, close_date, trade, internship];
        let errorMessages = ["Please enter a job title.", "Please enter a company name.", "Please enter a location.", "Please enter an expiration date.", "Please enter an expiration date in the future.", "Please choose an applicable trade.", "Please indicate whether this position is an internship."];
        errorElement.innerHTML = "";
        // If something fails validation show its matching error message
        for (let i = 0; i < validationConditions.length; i++) {
            if (!validationConditions[i]) {
                event.preventDefault();
                errorElement.innerHTML += errorMessages[i] + "<br>";
            }
        }
        // Strip out the protocol from the posting link field for consistency
        let postingLinkValue = document.getElementById('posting_link').value.trim();
        document.getElementById('posting_link').value = postingLinkValue.replace("https://", "").replace("http://", "");
        if (errorElement.innerHTML != "") {
            window.scrollTo({top:0, behavior:'smooth'});
        }
    } catch (err) {
        console.log(err);
        event.preventDefault();
    }
}

document.getElementById('add-job-form').addEventListener("submit", formSubmit);
