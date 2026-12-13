import {
    getHolidays,
    getNews,
    getHealthExpenditure,
    getEduExpenditure,
    getMilitaryExpenditure,
    getPlacesOfInterest,
    cancelPlacesOfInterestRequest,
    getCameras,
    getWeather,
    getFiveDayForecast,
    getFromRestCountries,
    getCurrencyInfo,
    getDataFromCoordinates
} from './getData.js';



var fetchAjax = function (address, query) {
    return $.ajax({
        url: address,
        type: "GET",
        dataType: "json",
        data: query
    });
}

$('#map, #country_menu').hide();
$('#mapLoadingContainer').show();

//Create Leaflet map
var map = L.map("map");
var mapStyle = {
    "fillColor": "#999595",
    "weight": 3,
    "opacity": 0.7,
    "color": "black",
    "dashArray": "20,10,5,5,5,10"
}
loadMap();

navigator.geolocation.getCurrentPosition(success, fail);

function success (position) {
    const lat =  position.coords.latitude;
    const lng = position.coords.longitude;

    getDataFromCoordinates(lat, lng);
}

function fail () {
    $("#country_menu").val('AF').change();
}


var boundingBox = {};



var mapBorder = null;
let countryBordersRequest = null;
let markers = L.markerClusterGroup({showCoverageOnHover: false});
let videos = L.markerClusterGroup({ spiderfyOnMaxZoom: false, disableClusteringAtZoom: 1});

var overlays = {
    'Places': markers,
    'Video Stations': videos,
}

var layerControl = L.control.layers(null, overlays, {position: 'bottomleft'}).addTo(map);

function setPlacesLayerAvailability(available) {
    const placesInput = Array.from(layerControl.getContainer().querySelectorAll('.leaflet-control-layers-selector'))
        .find(input => input.nextElementSibling?.textContent.trim() === 'Places');

    if (!placesInput) {
        console.error('Unable to find the Places layer selector.');
        return;
    }

    placesInput.disabled = !available;
    placesInput.closest('label').classList.toggle('places-layer-unavailable', !available);
    if (!available) {
        placesInput.checked = false;
        map.removeLayer(markers);
    }
}

setPlacesLayerAvailability(false);

//Create Bootstrap 5 modals for country info
var countryModal = new bootstrap.Modal($('#countryModal'));
var weatherModal = new bootstrap.Modal($('#weatherModal'));
var newsModal = new bootstrap.Modal($('#newsModal'));
var currencyModal = new bootstrap.Modal($('#currencyModal'));
var holidaysModal = new bootstrap.Modal($('#holidaysModal'));
var worldBankModal = new bootstrap.Modal($('#worldBankModal'));

//Weather Chart and Chart Data
const timeOfDay = [];
const temperature = [];
const bgroundColor = [];

const ctxWeather = $('#weatherChart');
const weatherChart = new Chart(ctxWeather, {
    type: 'line',
    data: {
        labels: timeOfDay,
        datasets: [{
            label: 'Temp in Celcius',
            data: temperature,
            backgroundColor: bgroundColor,
            borderWidth: 1
        }]
    },
    options: {
        animations: {
            tension: {
                duration: 1000,
                easing: 'linear',
                from: 1,
                to: 0,
                loop: true
            }
        },
        scales: {
            y: {
                beginAtZero: false
            }
        }
    }
})

//Health Expenditure Chart and chart data
const healthExpenditureDate = [];
const healthExpenditureValue = [];

const ctxHealth = $('#healthChart');
const healthChart = new Chart(ctxHealth, {
    type: 'line',
    data: {
        labels: healthExpenditureDate,
        datasets: [{
            label: 'Health',
            data: healthExpenditureValue,
            borderWidth: 2,
            borderColor: 'red',
            fill: false,
        }]
    },
    options: {
        responsive: true,
        plugins: {
            title: {
                display: true,
            },
            legend: {
                labels: {
                    usePointStyle: true,
                }
            }
        },
        interaction: {
            intersect: false,
        },
        scales: {
            x: {
                display: true,
                title: {
                    display: true,
                    text: 'Year',
                }
            },
            y: {
                display: true,
                title: {
                    display: true,
                    text: "% of GDP",
                    font: {
                        weight: 'bold'
                    },
                },
                beginAtZero: false,
            }
        }
    }
})

//Education Expenditure Chart and chart data
const eduExpenditureDate = [];
const eduExpenditureValue = [];

const ctxEdu = $('#eduChart');
const eduChart = new Chart(ctxEdu, {
    type: 'line',
    data: {
        labels: eduExpenditureDate,
        datasets: [{
            label: 'Education',
            data: eduExpenditureValue,
            borderWidth: 2,
            borderColor: 'blue',
            fill: false,
        }]
    },
    options: {
        responsive: true,
        plugins: {
            title: {
                display: true,
            },
            legend: {
                labels: {
                    usePointStyle: true,
                }
            }
        },
        interaction: {
            intersect: false,
        },
        scales: {
            x: {
                display: true,
                title: {
                    display: true,
                    text: 'Year',
                }
            },
            y: {
                display: true,
                title: {
                    display: true,
                    text: "% of GPD",
                    font: {
                        weight: 'bold'
                    },
                },
                beginAtZero: false,
            }
        }
    }
})

//Military Expenditure Chart and chart data
const militaryExpenditureDate = [];
const militaryExpenditureValue = [];

const ctxMil = $('#militaryChart');
const militaryChart = new Chart(ctxMil, {
    type: 'line',
    data: {
        labels: militaryExpenditureDate,
        datasets: [{
            label: 'Military',
            data: militaryExpenditureValue,
            borderWidth: 2,
            borderColor: 'green',
            fill: false,
        }]
    },
    options: {
        responsive: true,
        plugins: {
            title: {
                display: true,
            },
            legend: {
                labels: {
                    usePointStyle: true,
                }
            }
        },
        interaction: {
            intersect: false,
        },
        scales: {
            x: {
                display: true,
                title: {
                    display: true,
                    text: 'Year',
                }
            },
            y: {
                display: true,
                title: {
                    display: true,
                    text: "% of GDP",
                    font: {
                        weight: 'bold'
                    },
                },
                beginAtZero: false,
            }
        }
    }
})

//Add countries to country select menu
function populateSelectMenu () {
    var getGeoJson = fetchAjax(
        'Back/geoJsonQuery.php',
        {
            
        }
    );
    $.when(getGeoJson).then(function (result){
        for(let i= 0; i < result.data.length; i++){
            $('#country_menu').append(
                `<option class="country_menu_select" value="${result.data[i].iso_a2}">${result.data[i].name}</option>`)
            }
    });   
        
}

function loadMap () {
    L.tileLayer('https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=gce3UfFmnaOupUCQzm4b',
    {
    attribution: '<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>',
    style: 'https://api.maptiler.com/maps/basic-v2/style.json?key=gce3UfFmnaOupUCQzm4b'
    }).addTo(map);
}

function drawCountryBorders (iso) {
    if (countryBordersRequest) {
        countryBordersRequest.abort();
    }

    const request = fetchAjax(
        'Back/geoJsonCoordinates.php',
        {iso}
    );
    countryBordersRequest = request;
    $.when(request).then(function (result){
        if (countryBordersRequest !== request || iso !== $('#country_menu').val()) {
            return;
        }
        countryBordersRequest = null;

        //Check for previous selected country's border
        if(mapBorder){
            mapBorder.remove()
        }
        mapBorder = L.geoJson(result.data[0].coordinates, {style: 
            mapStyle
        }).addTo(map)
        //Center map view on newly selected country
        boundingBox = mapBorder.getBounds();
        map.fitBounds(mapBorder.getBounds())

        let initialBoundingBox = JSON.parse(JSON.stringify(mapBorder.getBounds()))
        getPlacesOfInterest(initialBoundingBox);
        
    }, function (error){
        if (countryBordersRequest !== request || error.statusText === 'abort') {
            return;
        }
        countryBordersRequest = null;
        console.error('Country borders request failed:', error.status, error.responseText);
    })
}

function loadEasyButtons () {
    L.easyButton('fa-globe', function(btn, map) {
        countryModal.toggle();
    }).addTo(map)

    L.easyButton('fa-sun', function (btn, map){
        weatherModal.toggle();
    }).addTo(map)

    L.easyButton('fa-dollar-sign', function (btn, map){
        currencyModal.toggle();
    }).addTo(map)

    L.easyButton("fa-newspaper", function(btn, map){
        newsModal.toggle();
    }).addTo(map)

    L.easyButton('fa-calendar', function (btn, map){
        holidaysModal.toggle();
    }).addTo(map)

    L.easyButton('fa-info', function (btn, map){
        worldBankModal.toggle();
    }).addTo(map);


}


$(document).ready(function (){
    populateSelectMenu();
    loadEasyButtons();

    $('#map, #country_menu').show();
    $('#mapLoadingContainer').hide();
})
$('#country_menu').change(function () {
    let countryIso = $('#country_menu').val();
    let countryName = $("#country_menu option:selected").text();

    cancelPlacesOfInterestRequest();
    getCameras(countryIso);
    drawCountryBorders(countryIso);
    getHolidays(countryIso);
    getNews(countryName);
    getHealthExpenditure(countryIso);
    getEduExpenditure(countryIso);
    getMilitaryExpenditure(countryIso);
    getWeather(countryIso);
    getFiveDayForecast(countryIso);
    getFromRestCountries(countryIso);
    getCurrencyInfo(countryIso);  
})


export {
    //Weather
    timeOfDay,
    bgroundColor,
    temperature,
    weatherChart,
    //Health Expenditure
    healthExpenditureDate,
    healthExpenditureValue,
    healthChart,
    //Education Expenditure
    eduExpenditureDate,
    eduExpenditureValue,
    eduChart,
    //Military Expenditure
    militaryExpenditureDate,
    militaryExpenditureValue,
    militaryChart,
    //Leaflet variables
    mapBorder,
    markers,
    map,
    videos,
    setPlacesLayerAvailability
}