from flask import Flask, request, jsonify, render_template
from flask_pymongo import PyMongo
from bson.objectid import ObjectId

app = Flask(__name__)

# Use a database name in the URI (e.g. hotel_db)
app.config["MONGO_URI"] = "mongodb://localhost:27017/hotel_db"
mongo = PyMongo(app)


# Uncomment and run this ONCE to insert sample rooms (then comment out again)
# sample_rooms = [
#     {"room_number": 101, "name": "Suite", "ac": True, "status": "Available"},
#     {"room_number": 102, "name": "Suite", "ac": True, "status": "Available"},
#     {"room_number": 201, "name": "Deluxe", "ac": True, "status": "Available"},
#     {"room_number": 301, "name": "Standard", "ac": False, "status": "Available"},
#     {"room_number": 401, "name": "Family", "ac": True, "status": "Available"}
# ]
# mongo.db.rooms.insert_many(sample_rooms)


@app.route('/')
def index():
    return render_template("index.html")


@app.route('/add_room', methods=['POST'])
def add_room():
    data = request.get_json(force=True) or {}
    # optional: validate required fields here
    room_id = mongo.db.rooms.insert_one(data).inserted_id
    return jsonify({"msg": "Room added", "id": str(room_id)}), 201


@app.route('/rooms', methods=['GET', 'POST'])
def manage_rooms():
    if request.method == 'POST':
        data = request.get_json(force=True) or {}
        # try to normalize room_number type if present
        if "room_number" in data:
            try:
                data["room_number"] = int(data["room_number"])
            except (ValueError, TypeError):
                pass
        room_id = mongo.db.rooms.insert_one(data).inserted_id
        return jsonify({"msg": "Room added", "id": str(room_id)}), 201

    rooms = list(mongo.db.rooms.find())
    for room in rooms:
        room["_id"] = str(room["_id"])
    return jsonify(rooms), 200


@app.route('/bookings', methods=['GET', 'POST'])
def manage_bookings():
    if request.method == 'POST':
        data = request.get_json(force=True) or {}
        # Ensure room_number is an int if your DB stores it as int
        if "room_number" in data:
            try:
                data["room_number"] = int(data["room_number"])
            except (ValueError, TypeError):
                return jsonify({"msg": "Invalid room_number"}), 400

        booking_id = mongo.db.bookings.insert_one(data).inserted_id

        # Update the room status to Booked
        result = mongo.db.rooms.update_one(
            {"room_number": data.get("room_number")},
            {"$set": {"status": "Booked"}}
        )
        app.logger.debug("Update result: %s", result.modified_count)
        return jsonify({"msg": "Booking successful", "id": str(booking_id)}), 201

    bookings = list(mongo.db.bookings.find())
    for booking in bookings:
        booking["_id"] = str(booking["_id"])
    return jsonify(bookings), 200


@app.route('/cancel_booking/<room_number>', methods=['DELETE'])
def cancel_booking(room_number):
    # try converting to int to match stored type
    try:
        room_number_converted = int(room_number)
    except ValueError:
        room_number_converted = room_number

    # Remove the booking (first matching)
    mongo.db.bookings.delete_one({"room_number": room_number_converted})

    # Set room status back to Available
    result = mongo.db.rooms.update_one(
        {"room_number": room_number_converted},
        {"$set": {"status": "Available"}}
    )
    app.logger.debug("Cancel update result: %s", result.modified_count)
    return jsonify({"msg": "Booking canceled successfully."}), 200


@app.route('/users', methods=['GET', 'POST'])
def manage_users():
    if request.method == 'POST':
        data = request.get_json(force=True) or {}
        user_id = mongo.db.users.insert_one(data).inserted_id
        return jsonify({"msg": "User saved", "id": str(user_id)}), 201

    users = list(mongo.db.users.find())
    for user in users:
        user["_id"] = str(user["_id"])
    return jsonify(users), 200


if __name__ == '__main__':
    # set debug=False in production
    app.run(debug=True)
