document.addEventListener("DOMContentLoaded", () => {
    // Helper to get room name
    function getRoomName(room) {
        if (room.name) return room.name;
        return `Room ${room.room_number}`;
    }

    // Safe DOM getters
    const tableBody = document.getElementById("room-table-body");
    const roomSelect = document.getElementById("room-select");
    const cancelRoomSelect = document.getElementById("cancel-room-select");
    const bookingForm = document.getElementById("booking-form");
    const cancelForm = document.getElementById("cancel-form");
    const userForm = document.getElementById("user-form");
    const bookingMessage = document.getElementById("booking-message");
    const cancelMessage = document.getElementById("cancel-message");

    // If critical elements missing, stop (prevents runtime errors)
    if (!tableBody || !roomSelect || !cancelRoomSelect) {
        console.error("Missing required DOM elements for room UI.");
        return;
    }

    // Clear messages helper
    function clearMessages() {
        if (bookingMessage) { bookingMessage.textContent = ""; }
        if (cancelMessage) { cancelMessage.textContent = ""; }
    }

    // Fetch all rooms and update UI
    async function fetchAndUpdateRooms() {
        try {
            const res = await fetch('/rooms');
            if (!res.ok) throw new Error(`Failed to fetch rooms (${res.status})`);
            const rooms = await res.json();

            // Clear previous data
            tableBody.innerHTML = '';
            roomSelect.innerHTML = '<option value="">-- Select Room --</option>';
            cancelRoomSelect.innerHTML = '<option value="">-- Select Room --</option>';
            clearMessages();

            if (!Array.isArray(rooms)) {
                console.warn("Rooms response is not an array:", rooms);
                return;
            }

            rooms.forEach(room => {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td>${getRoomName(room)}</td>
                    <td>${room.room_number}</td>
                    <td>${room.ac ? 'Yes' : 'No'}</td>
                    <td class="${room.status === 'Available' ? 'available' : 'booked'}">${room.status}</td>
                `;
                tableBody.appendChild(row);

                if (room.status === 'Available') {
                    const option = document.createElement("option");
                    option.value = room.room_number;
                    option.textContent = `${getRoomName(room)} (${room.room_number})`;
                    roomSelect.appendChild(option);
                }

                if (room.status === 'Booked') {
                    const option = document.createElement("option");
                    option.value = room.room_number;
                    option.textContent = `${getRoomName(room)} (${room.room_number})`;
                    cancelRoomSelect.appendChild(option);
                }
            });
        } catch (err) {
            console.error("Error fetching rooms:", err);
            alert("Failed to load rooms. Please refresh the page.");
        }
    }

    // Initial load
    fetchAndUpdateRooms();

    // Booking handler
    if (bookingForm) {
        bookingForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearMessages();

            const form = e.target;
            const selected = form["room-select"].value;
            if (!selected) {
                if (bookingMessage) {
                    bookingMessage.textContent = "Please select a room to book.";
                    bookingMessage.style.color = "var(--danger)";
                } else {
                    alert("Please select a room to book.");
                }
                return;
            }

            const bookingData = {
                room_number: Number(selected), // send numeric room number
                check_in_date: form["check-in-date"].value || null,
                check_in_time: form["check-in-time"].value || null,
                check_out_date: form["check-out-date"].value || null,
                check_out_time: form["check-out-time"].value || null,
            };

            try {
                const response = await fetch('/bookings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bookingData),
                });

                const payload = await response.json().catch(() => ({}));

                if (response.ok) {
                    if (bookingMessage) {
                        bookingMessage.textContent = `Booking successful for room ${bookingData.room_number}!`;
                        bookingMessage.style.color = "var(--success)";
                    } else {
                        alert(`Booking successful for room ${bookingData.room_number}!`);
                    }
                    form.reset();
                    await fetchAndUpdateRooms();
                } else {
                    const errMsg = payload.msg || payload.error || `Booking failed (${response.status})`;
                    throw new Error(errMsg);
                }
            } catch (err) {
                if (bookingMessage) {
                    bookingMessage.textContent = "Error: " + err.message;
                    bookingMessage.style.color = "var(--danger)";
                } else {
                    alert("Error: " + err.message);
                }
                console.error(err);
            }
        });
    }

    // Cancellation handler
    if (cancelForm) {
        cancelForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearMessages();

            const roomNumber = e.target["cancel-room-select"].value;
            if (!roomNumber) {
                if (cancelMessage) {
                    cancelMessage.textContent = "Please select a booked room to cancel.";
                    cancelMessage.style.color = "var(--danger)";
                } else {
                    alert("Please select a booked room to cancel.");
                }
                return;
            }

            try {
                const response = await fetch(`/cancel_booking/${encodeURIComponent(roomNumber)}`, {
                    method: 'DELETE',
                });

                const payload = await response.json().catch(() => ({}));

                if (response.ok) {
                    if (cancelMessage) {
                        cancelMessage.textContent = `Booking for room ${roomNumber} canceled!`;
                        cancelMessage.style.color = "var(--success)";
                    } else {
                        alert(`Booking for room ${roomNumber} canceled!`);
                    }
                    await fetchAndUpdateRooms();
                } else {
                    const errMsg = payload.msg || payload.error || `Cancellation failed (${response.status})`;
                    throw new Error(errMsg);
                }
            } catch (err) {
                if (cancelMessage) {
                    cancelMessage.textContent = "Error: " + err.message;
                    cancelMessage.style.color = "var(--danger)";
                } else {
                    alert("Error: " + err.message);
                }
                console.error(err);
            }
        });
    }

    // User form handler (Gmail validation)
    if (userForm) {
        userForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const form = e.target;
            const email = (form["email"].value || "").trim();
            const name = (form["name"].value || "").trim();
            const contact = (form["contact"].value || "").trim();

            // Validate Gmail strictly
            const isValidGmail = /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(email);
            if (!isValidGmail) {
                alert("Please enter a valid Gmail address!");
                return;
            }

            const userData = { name, contact, email };
            try {
                const response = await fetch('/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(userData),
                });

                if (response.ok) {
                    alert("User saved successfully!");
                    form.reset();
                } else {
                    const payload = await response.json().catch(() => ({}));
                    const errMsg = payload.msg || payload.error || `User save failed (${response.status})`;
                    throw new Error(errMsg);
                }
            } catch (err) {
                alert("Error: " + err.message);
                console.error(err);
            }
        });
    }
});
