const axios = require("axios");

module.exports.geocodeLocation = async (location) => {
    const url = "https://nominatim.openstreetmap.org/search";

    const response = await axios.get(url, {
        timeout: 10000,
        params: {
            q: location,
            format: "json",
            limit: 1,
        },
        headers: {
            "User-Agent": "TripNest/1.0 (learning project)",
        },
    });

    if (response.data.length === 0) {
        return null;
    }

    return {
        lat: Number(response.data[0].lat),
        lng: Number(response.data[0].lon),
    };
};
