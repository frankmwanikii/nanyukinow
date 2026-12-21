import { resolveListingTier } from '@/data/listingTiers';
import {
    listingHasSubcategory,
    listingSubcategories,
    subcategoryLabel,
} from '@/utils/listingSubcategories';

/** Featured hero marquee — resolved to real listings below (see `featured`). */
export const FEATURED_LISTING_IDS = ['w1', 't4', 2];

export const listings = [
    {
        id: 1,
        title: 'Sportsman Arms Hotel',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Hotels',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        lat: -0.0108,
        lng: 37.0725,
    },
    {
        id: 2,
        title: 'Trout Tree Restaurant',
        location: 'Timau',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Garden Restaurant',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        tier: 'featured',
        lat: 0.0214,
        lng: 37.0682,
    },
    {
        id: 3,
        title: 'Mt Kenya Wildlife Conservancy',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1456926638090-c60cd07ea953?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        lat: -0.0412,
        lng: 37.091,
    },
    {
        id: 4,
        title: 'Kongoni Camp',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Lodges & Camps',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        lat: -0.0385,
        lng: 37.045,
    },
    {
        id: 5,
        title: "Barney's Restaurant & Bar",
        location: 'Timau',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Bars & Lounges',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        lat: -0.0142,
        lng: 37.0718,
    },
    {
        id: 6,
        title: 'Nanyuki Airfield Adventures',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Outdoor & Adventure',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        lat: 0.0615,
        lng: 37.0412,
    },
];

export const trending = [
    {
        id: 't1',
        title: 'Solio Game Reserve Day Trip',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1000&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        lat: -0.095,
        lng: 36.99,
    },
    {
        id: 't2',
        title: 'Coffee at Le Rustique',
        location: 'Timau',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Cafes',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=80',
        logo: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=120&q=80',
        lat: -0.0178,
        lng: 37.0695,
    },
    {
        id: 't3',
        title: 'Ol Pejeta Conservancy',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1000&q=80',
        logo: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=120&q=80',
        lat: 0.018,
        lng: 36.905,
    },
    {
        id: 't4',
        title: 'Mount Kenya Safari Club',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Safari Lodges',
        rating: 4.8,
        tier: 'premium',
        image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.002,
        lng: 37.098,
    },
    {
        id: 't5',
        title: 'Trout Tree Restaurant',
        location: 'Timau',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Garden Restaurant',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
        logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=120&q=80',
        lat: 0.0214,
        lng: 37.0682,
    },
    {
        id: 't6',
        title: 'Equator Monument Visit',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Outdoor & Adventure',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: 0.0002,
        lng: 37.0605,
    },
];

export const activities = [
    {
        id: 'a1',
        title: 'Mount Kenya Day Hike',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Outdoor & Adventure',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=120&q=80',
        lat: -0.05,
        lng: 37.2,
    },
    {
        id: 'a2',
        title: 'Equator Monument Visit',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Outdoor & Adventure',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: 0.0002,
        lng: 37.0605,
    },
    {
        id: 'a3',
        title: 'Ranch Horseback Safari',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Outdoor & Adventure',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1598974357801-cbca100e65e3?auto=format&fit=crop&w=120&q=80',
        lat: -0.062,
        lng: 37.02,
    },
];

export const wildlifeSafaris = [
    {
        id: 'w1',
        title: 'Ol Pejeta Conservancy',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.9,
        tier: 'premium',
        image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=120&q=80',
        lat: 0.018,
        lng: 36.905,
    },
    {
        id: 'w2',
        title: 'Solio Game Reserve Day Trip',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        lat: -0.095,
        lng: 36.99,
    },
    {
        id: 'w3',
        title: 'Mt Kenya Wildlife Conservancy',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: -0.03,
        lng: 37.08,
    },
    {
        id: 'w4',
        title: 'Sweetwaters Chimpanzee Sanctuary',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=120&q=80',
        lat: 0.01,
        lng: 36.91,
    },
    {
        id: 'w5',
        title: 'Laikipia Predator Project',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        lat: 0.025,
        lng: 37.05,
    },
    {
        id: 'w6',
        title: 'Night Game Drive Experience',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1456926638090-c60cd07ea953?auto=format&fit=crop&w=120&q=80',
        lat: -0.04,
        lng: 36.95,
    },
    {
        id: 'w7',
        title: 'Borana Conservancy Walk',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: 0.03,
        lng: 37.1,
    },
    {
        id: 'w8',
        title: 'Lewa Wildlife Conservancy',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=120&q=80',
        lat: 0.2,
        lng: 37.42,
    },
    {
        id: 'w9',
        title: 'Rhino Tracking Safari',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        lat: 0.015,
        lng: 36.92,
    },
    {
        id: 'w10',
        title: 'Birding at Segera',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1444464666168-49d633b96797?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: 0.05,
        lng: 36.88,
    },
    {
        id: 'w11',
        title: 'Elephant Orphanage Visit',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1564760055775-d63b17a55c44?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=120&q=80',
        lat: -0.02,
        lng: 37.01,
    },
    {
        id: 'w12',
        title: 'Samburu Day Excursion',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1456926638090-c60cd07ea953?auto=format&fit=crop&w=120&q=80',
        lat: 0.08,
        lng: 37.53,
    },
    {
        id: 'w13',
        title: 'Mugie Conservancy Safari',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        lat: 0.55,
        lng: 36.7,
    },
    {
        id: 'w14',
        title: 'Loisaba Star Beds & Wildlife',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: 0.72,
        lng: 36.65,
    },
    {
        id: 'w15',
        title: 'Buffalo Springs Picnic Safari',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1552410260-0fd9b577afa6?auto=format&fit=crop&w=120&q=80',
        lat: 0.55,
        lng: 37.6,
    },
    {
        id: 'w16',
        title: 'Ngare Ndare Forest Walk',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=120&q=80',
        lat: 0.05,
        lng: 37.35,
    },
    {
        id: 'w17',
        title: 'Grevy Zebra Tracking',
        location: 'Nanyuki',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        lat: 0.12,
        lng: 37.15,
    },
    {
        id: 'w18',
        title: 'Dawn Plains Game Drive',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Wildlife & Nature',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1456926638090-c60cd07ea953?auto=format&fit=crop&w=120&q=80',
        lat: 0.022,
        lng: 36.9,
    },
];

export const airbnbs = [
    {
        id: 'ab1',
        title: 'Cedar View Cottage',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.012,
        lng: 37.07,
    },
    {
        id: 'ab2',
        title: 'Skyline Airbnb Loft',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.016,
        lng: 37.0688,
    },
    {
        id: 'ab3',
        title: 'Mount Kenya Garden Studio',
        location: 'Naromoru',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.02,
        lng: 37.05,
    },
    {
        id: 'ab4',
        title: 'Equator Homestead',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: 0.001,
        lng: 37.06,
    },
    {
        id: 'ab5',
        title: 'Timau Farmhouse Stay',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: 0.02,
        lng: 37.07,
    },
    {
        id: 'ab6',
        title: 'Laikipia Loft Retreat',
        location: 'Naromoru',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.015,
        lng: 37.04,
    },
    {
        id: 'ab7',
        title: 'Stone Cottage Nanyuki',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.018,
        lng: 37.072,
    },
    {
        id: 'ab8',
        title: 'Highland Guest Flat',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.01,
        lng: 37.065,
    },
    {
        id: 'ab9',
        title: 'Acacia Courtyard Airbnb',
        location: 'Naromoru',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.025,
        lng: 37.055,
    },
    {
        id: 'ab10',
        title: 'Riverbend Cabin',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.03,
        lng: 37.08,
    },
    {
        id: 'ab11',
        title: 'Townhouse on Kenyatta',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.014,
        lng: 37.071,
    },
    {
        id: 'ab12',
        title: 'Safari Plain Bungalow',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: 0.015,
        lng: 37.06,
    },
    {
        id: 'ab13',
        title: 'Pinecrest Family Home',
        location: 'Naromoru',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.008,
        lng: 37.045,
    },
    {
        id: 'ab14',
        title: 'Sunset Deck Apartment',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1502672023488-70e2348df5b6?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.021,
        lng: 37.068,
    },
    {
        id: 'ab15',
        title: 'Quiet Lane Studio',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.005,
        lng: 37.075,
    },
    {
        id: 'ab16',
        title: 'Olive Grove Airbnb',
        location: 'Naromoru',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.028,
        lng: 37.05,
    },
    {
        id: 'ab17',
        title: 'Nanyuki Nest Suite',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.011,
        lng: 37.0735,
    },
    {
        id: 'ab18',
        title: 'Ranch Gate Cottage',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: 0.018,
        lng: 37.055,
    },
];

export const recent = [
    {
        id: 'r1',
        title: 'Cedar House Kitchen',
        location: 'Nanyuki',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Restaurants',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=120&q=80',
        lat: -0.0195,
        lng: 37.074,
    },
    {
        id: 'r2',
        title: 'Highland Spa Retreat',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Spas & Wellness',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=120&q=80',
        lat: -0.085,
        lng: 37.055,
    },
    {
        id: 'r3',
        title: 'Market Street Gallery',
        location: 'Naromoru',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Gifts & Souvenirs',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=120&q=80',
        lat: -0.0135,
        lng: 37.0702,
    },
];

/** Extra listings so every main category has explore coverage. */
const extras = [
    {
        id: 'e1',
        title: 'Mount Kenya Safari Club',
        location: 'Nanyuki',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Safari Lodges',
        rating: 4.9,
        image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.002,
        lng: 37.098,
    },
    {
        id: 'e2',
        title: 'Skyline Airbnb Loft',
        location: 'Timau',
        category: 'Stay',
        categoryKey: 'stay',
        subcategory: 'Airbnbs',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.016,
        lng: 37.0688,
    },
    {
        id: 'e3',
        title: 'Equator Bakery',
        location: 'Naromoru',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Bakery & Desserts',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=120&q=80',
        lat: -0.0151,
        lng: 37.0732,
    },
    {
        id: 'rn1',
        title: 'Root North Farmshop & Cafe',
        location: 'Timau',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Cafes',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=120&q=80',
        badge: 'top',
        phone: '+254 703 564 727',
        tagline: 'Farm-to-table café on the Timau road',
        priceLevel: '$$',
        lat: 0.0285,
        lng: 37.245,
    },
    {
        id: 'e4',
        title: 'Laikipia Outdoor BBQ',
        location: 'Nanyuki',
        category: 'Eat & Drink',
        categoryKey: 'eatDrink',
        subcategory: 'Pork Joint & BBQ',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=120&q=80',
        lat: -0.022,
        lng: 37.066,
    },
    {
        id: 'e5',
        title: 'Nanyuki Gym & CrossFit',
        location: 'Timau',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Gym & Fitness',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=120&q=80',
        lat: -0.0188,
        lng: 37.0765,
    },
    {
        id: 'e6',
        title: 'Night Owl Lounge',
        location: 'Naromoru',
        category: 'Things to do',
        categoryKey: 'thingsToDo',
        subcategory: 'Nightlife',
        rating: 4.2,
        image: 'https://images.unsplash.com/photo-1566417713940-ae115aa360a0?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=120&q=80',
        lat: -0.0128,
        lng: 37.069,
    },
    {
        id: 'e7',
        title: 'Laikipia Trails Guides',
        location: 'Nanyuki',
        category: 'Services',
        categoryKey: 'services',
        subcategory: 'Tours & Guides',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1456926638090-c60cd07ea953?auto=format&fit=crop&w=120&q=80',
        lat: -0.0095,
        lng: 37.071,
    },
    {
        id: 'e8',
        title: 'Equator Medical Centre',
        location: 'Timau',
        category: 'Services',
        categoryKey: 'services',
        subcategory: 'Health & Medical',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.0148,
        lng: 37.0755,
    },
    {
        id: 'e9',
        title: 'Highland Car Hire',
        location: 'Naromoru',
        category: 'Services',
        categoryKey: 'services',
        subcategory: 'Car Hire',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: 0.055,
        lng: 37.038,
    },
    {
        id: 'e10',
        title: 'Glow Beauty Studio',
        location: 'Nanyuki',
        category: 'Services',
        categoryKey: 'services',
        subcategory: 'Beauty & Personal Care',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=120&q=80',
        lat: -0.0156,
        lng: 37.072,
    },
    {
        id: 'e11',
        title: 'Cleanshelf Supermarket',
        location: 'Timau',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Supermarkets',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=120&q=80',
        lat: -0.0172,
        lng: 37.0708,
    },
    {
        id: 'e11b',
        title: 'Highland Tech Hub',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Electronics',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=120&q=80',
        lat: -0.0142,
        lng: 37.0715,
    },
    {
        id: 'e11c',
        title: 'Simu Point Gadgets',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Mobile Phones & Gadgets',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=120&q=80',
        lat: -0.0158,
        lng: 37.0692,
    },
    {
        id: 'e11d',
        title: 'Town Kiosk & General Store',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Local Shops',
        rating: 4.2,
        image: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=120&q=80',
        lat: -0.0161,
        lng: 37.0701,
    },
    {
        id: 'e11e',
        title: 'Cedar Lane Boutique',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Boutique & Apparel',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=120&q=80',
        lat: -0.0148,
        lng: 37.0688,
    },
    {
        id: 'e11f',
        title: 'Party Pop Supplies',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Party Items',
        rating: 4.1,
        image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=120&q=80',
        lat: -0.0152,
        lng: 37.0712,
    },
    {
        id: 'e11g',
        title: 'Bloom & Stem Florals',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Flower & Decor',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1459411552884-841db9b3cb2d?auto=format&fit=crop&w=120&q=80',
        lat: -0.0138,
        lng: 37.0695,
    },
    {
        id: 'e12',
        title: 'Maasai Market Curios',
        location: 'Naromoru',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'Curios & Souvenirs',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=120&q=80',
        lat: -0.0115,
        lng: 37.0738,
    },
    {
        id: 'e13',
        title: 'Savanna Fashion House',
        location: 'Nanyuki',
        category: 'Shopping',
        categoryKey: 'shopping',
        subcategory: 'African Fashions',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=120&q=80',
        lat: -0.0139,
        lng: 37.0685,
    },
    {
        id: 'e14',
        title: 'Cedar Grove Estate — For Sale',
        location: 'Timau',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Sale',
        propertyType: 'Mansion',
        rating: 4.6,
        image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.072,
        lng: 37.048,
    },
    {
        id: 'e14b',
        title: 'Simba Ridge Villa',
        location: 'Nanyuki',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Sale',
        propertyType: 'Villa',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=120&q=80',
        lat: -0.0185,
        lng: 37.065,
    },
    {
        id: 'e14c',
        title: 'Greenfields Bungalow',
        location: 'Timau',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Sale',
        propertyType: 'Bungalow',
        rating: 4.4,
        image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=120&q=80',
        lat: -0.055,
        lng: 37.052,
    },
    {
        id: 'e15',
        title: 'Townview Flat — For Rent',
        location: 'Naromoru',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Rent',
        propertyType: 'Apartment',
        rating: 4.2,
        image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.0165,
        lng: 37.0748,
    },
    {
        id: 'e15b',
        title: 'Market Road Bedsitter',
        location: 'Nanyuki',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Rent',
        propertyType: 'Bedsitter',
        rating: 4.0,
        image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        lat: -0.0145,
        lng: 37.071,
    },
    {
        id: 'e15c',
        title: 'Hillside Maisonette',
        location: 'Nanyuki',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Rent',
        propertyType: 'Maisonette',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=120&q=80',
        lat: -0.021,
        lng: 37.068,
    },
    {
        id: 'e16',
        title: 'Warehouse Bay — For Lease',
        location: 'Nanyuki',
        category: 'Properties',
        categoryKey: 'properties',
        subcategory: 'For Lease',
        propertyType: 'Warehouse',
        rating: 4.1,
        image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=120&q=80',
        lat: -0.028,
        lng: 37.082,
    },
    {
        id: 'e17',
        title: 'Nanyuki Jazz Night',
        location: 'Nanyuki',
        category: 'Events',
        categoryKey: 'events',
        subcategory: 'Music & Entertainment',
        rating: 4.7,
        image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
        eventPoster:
            'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=120&q=80',
        venue: 'Town Terrace',
        startDate: '2026-09-28T19:30:00+03:00',
        endDate: '2026-09-28T22:15:00+03:00',
        ticketPrice: 'From KES 1,200',
        earlyBirdPrice: 'KES 1,200',
        gatePrice: 'KES 1,500',
        ticketUrl: 'https://pay.nanyukinow.co.ke/tickets/nanyuki-jazz-night',
        lat: -0.011,
        lng: 37.0728,
    },
    {
        id: 'e18',
        title: 'Community Harvest Fair',
        location: 'Naromoru',
        category: 'Events',
        categoryKey: 'events',
        subcategory: 'Family & Kids',
        rating: 4.5,
        image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=900&q=80',
        eventPoster:
            'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=120&q=80',
        venue: 'Naromoru Community Grounds',
        startDate: '2026-10-11T09:00:00+03:00',
        endDate: '2026-10-12T17:00:00+03:00',
        ticketPrice: 'Free entry',
        earlyBirdPrice: 'Free',
        gatePrice: 'Free',
        ticketUrl: 'https://pay.nanyukinow.co.ke/tickets/community-harvest-fair',
        lat: -0.025,
        lng: 37.065,
    },
    {
        id: 'e19',
        title: 'Conservancy Charity Run',
        location: 'Nanyuki',
        category: 'Events',
        categoryKey: 'events',
        subcategory: 'Wildlife & Conservation',
        rating: 4.8,
        image: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=900&q=80',
        eventPoster:
            'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=120&q=80',
        venue: 'Ol Pejeta Conservancy Gate',
        startDate: '2026-11-08T06:30:00+03:00',
        endDate: '2026-11-08T12:00:00+03:00',
        ticketPrice: 'From KES 2,000',
        earlyBirdPrice: 'KES 2,000',
        gatePrice: 'KES 2,500',
        ticketUrl: 'https://pay.nanyukinow.co.ke/tickets/conservancy-charity-run',
        lat: 0.02,
        lng: 36.92,
    },
    {
        id: 'e20',
        title: 'Business Networking Mixer',
        location: 'Timau',
        category: 'Events',
        categoryKey: 'events',
        subcategory: 'Business & Networking',
        rating: 4.3,
        image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=80',
        eventPoster:
            'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
        logo: 'https://images.unsplash.com/photo-1560179707-f14f90ef2aca?auto=format&fit=crop&w=120&q=80',
        venue: 'Timau Club Lounge',
        startDate: '2026-10-02T17:00:00+03:00',
        endDate: '2026-10-02T20:00:00+03:00',
        ticketPrice: 'From KES 600',
        earlyBirdPrice: 'KES 600',
        gatePrice: 'KES 800',
        ticketUrl: 'https://pay.nanyukinow.co.ke/tickets/business-networking-mixer',
        lat: -0.0088,
        lng: 37.0692,
    },
];

/** @deprecated use categoryKeys from @/data/categories */
export { categoryKeys } from './categories';

/** Areas covered by Nanyuki Now listings. */
export const LOOK_LOCATIONS = ['Nanyuki', 'Timau', 'Naromoru'];

/** Special Explore location filter: sort by live device position. */
export const NEAR_ME_LOCATION = 'near-me';

/** Max distance for “Near me” results (km). */
export const NEAR_ME_RADIUS_KM = 40;

const AREA_COORDS = {
    Nanyuki: { lat: -0.0167, lng: 37.0728 },
    Timau: { lat: 0.082, lng: 37.239 },
    Naromoru: { lat: -0.163, lng: 37.017 },
};

export function listingHasCoordinates(item) {
    return (
        Number.isFinite(Number(item?.lat ?? item?.latitude)) &&
        Number.isFinite(Number(item?.lng ?? item?.longitude))
    );
}

/** Great-circle distance in kilometres. */
export function distanceKm(lat1, lng1, lat2, lng2) {
    const toRad = (degrees) => (degrees * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) ** 2;

    return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

/** Human label for card rows, e.g. "850 m away" / "12 km away". */
export function formatDistanceAway(km) {
    const value = Number(km);
    if (!Number.isFinite(value) || value < 0) {
        return null;
    }
    if (value < 1) {
        return `${Math.max(1, Math.round(value * 1000))} m away`;
    }
    if (value < 10) {
        return `${value.toFixed(1)} km away`;
    }
    return `${Math.round(value)} km away`;
}

function resolveLocation(item, index = 0) {
    if (LOOK_LOCATIONS.includes(item.location)) {
        return item.location;
    }
    if (LOOK_LOCATIONS.includes(item.area)) {
        return item.area;
    }

    const raw = `${item.location || ''} ${item.title || ''}`.toLowerCase();

    if (raw.includes('timau')) return 'Timau';
    if (
        raw.includes('naro moru') ||
        raw.includes('naromoru') ||
        raw.includes('naro-moru')
    ) {
        return 'Naromoru';
    }
    if (
        raw.includes('nanyuki') ||
        raw.includes('ol pejeta') ||
        raw.includes('solio') ||
        raw.includes('sirimon') ||
        raw.includes('laikipia') ||
        raw.includes('airfield') ||
        raw.includes('sportsman')
    ) {
        return 'Nanyuki';
    }

    return LOOK_LOCATIONS[index % LOOK_LOCATIONS.length];
}

function jitterCoord(base, index, spread = 0.018) {
    const offset = ((index % 7) - 3) * (spread / 3);
    return Number((base + offset).toFixed(5));
}

export function slugifyTitle(title) {
    return String(title || '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-{2,}/g, '-');
}

export function listingSlug(title, id) {
    const base = slugifyTitle(title);

    if (base) return base;
    return `listing-${id ?? 'unknown'}`;
}

/**
 * Deduplicated catalogue for the Explore page.
 * Home sections keep their own curated arrays above.
 */
export const allListings = (() => {
    const map = new Map();
    [...listings, ...trending, ...activities, ...wildlifeSafaris, ...airbnbs, ...recent, ...extras].forEach(
        (item) => {
            if (!map.has(String(item.id))) {
                map.set(String(item.id), item);
            }
        },
    );
    return Array.from(map.values());
})();

/** Unique slug map so duplicate titles get a stable -id suffix. */
const listingSlugById = (() => {
    const used = new Map();
    const byId = new Map();

    allListings.forEach((item) => {
        let slug = listingSlug(item.title, item.id);
        if (used.has(slug) && used.get(slug) !== String(item.id)) {
            slug = `${slug}-${item.id}`;
        }
        used.set(slug, String(item.id));
        byId.set(String(item.id), slug);
    });

    return byId;
})();

export function slugForListing(listing) {
    if (!listing) return 'listing';
    if (listing.slug) return listing.slug;
    return (
        listingSlugById.get(String(listing.id)) ||
        listingSlug(listing.title, listing.id)
    );
}

export function enrichListing(item, index = 0) {
    const phones = [
        '+254 700 112 334',
        '+254 722 445 668',
        '+254 733 901 220',
        '+254 711 556 890',
    ];
    const prices = ['$', '$$', '$$$'];
    const hasCoords =
        Number.isFinite(Number(item.lat ?? item.latitude)) &&
        Number.isFinite(Number(item.lng ?? item.longitude));
    const location = item.location || item.city || resolveLocation(item, index);
    const center = AREA_COORDS[location];
    const slug = item.slug || slugForListing(item);

    return {
        ...item,
        slug,
        location,
        area: item.area || location,
        lat: hasCoords
            ? Number(item.lat ?? item.latitude)
            : center
              ? jitterCoord(center.lat, index)
              : item.lat,
        lng: hasCoords
            ? Number(item.lng ?? item.longitude)
            : center
              ? jitterCoord(center.lng, index + 2, 0.022)
              : item.lng,
        // null = hours unknown. Do not invent "open" for catalogue cards.
        isOpen:
            item.isOpen === true
                ? true
                : item.isOpen === false
                  ? false
                  : null,
        phone: item.phone ?? phones[index % phones.length],
        tagline:
            typeof item.tagline === 'string' && item.tagline.trim() !== ''
                ? item.tagline.trim()
                : null,
        priceLevel: item.priceLevel ?? item.price_range ?? prices[index % prices.length],
        verified: item.verified ?? true,
        score:
            item.score ??
            (item.rating != null ? (item.rating * 2).toFixed(1) : null),
        tier: resolveListingTier(item, index),
    };
}

/**
 * Handpicked Gold List for the home page.
 * Load more reveals the next batch of curated listings.
 */
export const goldList = (() => {
    const ranked = allListings
        .map((item, index) => enrichListing(item, index))
        .filter((item) => (item.rating ?? 0) >= 4.3 || item.badge === 'top')
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

    if (ranked.length >= 12) return ranked;

    const seen = new Set(ranked.map((item) => String(item.id)));
    const filler = allListings
        .map((item, index) => enrichListing(item, index))
        .filter((item) => !seen.has(String(item.id)));

    return [...ranked, ...filler];
})();

export function getListingById(id) {
    if (id == null || id === '') return null;
    const index = allListings.findIndex((item) => String(item.id) === String(id));
    if (index === -1) return null;
    return enrichListing(allListings[index], index);
}

/** Lookup by name slug (preferred) or legacy id. */
export function getListingBySlug(slugOrId) {
    if (slugOrId == null || slugOrId === '') return null;
    const key = String(slugOrId);

    const index = allListings.findIndex((item) => {
        const slug = item.slug || slugForListing(item);
        return slug === key;
    });
    if (index !== -1) {
        return enrichListing(allListings[index], index);
    }

    return getListingById(key);
}

export function listingHref(listing) {
    const slug = slugForListing(listing);
    return `/listings/${encodeURIComponent(slug)}`;
}

/** Hero marquee cards — real listings so clicks open detail pages. */
export const featured = FEATURED_LISTING_IDS.map((id) => {
    const listing = getListingById(id);
    if (!listing) return null;
    return {
        ...listing,
        href: listingHref(listing),
    };
}).filter(Boolean);

export function getRelatedListings(listing, relatedIds = [], limit = 3) {
    if (!listing) return [];
    const byId = new Map(
        allListings.map((item, index) => [
            String(item.id),
            enrichListing(item, index),
        ]),
    );
    const picked = [];
    const seen = new Set([String(listing.id)]);

    const listingSubs = listingSubcategories(listing);
    const sameSubcategory = (item) => {
        if (!listingSubs.length) return false;
        return listingSubcategories(item).some((sub) =>
            listingSubs.includes(sub),
        );
    };

    const sameCategory = (item) =>
        item.categoryKey === listing.categoryKey ||
        item.category === listing.category;

    const tryAdd = (item) => {
        if (!item || seen.has(String(item.id))) return false;
        picked.push(item);
        seen.add(String(item.id));
        return picked.length >= limit;
    };

    // 1) Explicit related IDs that match this subcategory / category
    for (const rid of relatedIds) {
        const item = byId.get(String(rid));
        if (!item) continue;
        if (sameSubcategory(item) || sameCategory(item)) {
            if (tryAdd(item)) return picked;
        }
    }

    // 2) Same subcategory (e.g. all Airbnbs)
    if (listingSubs.length) {
        for (const item of byId.values()) {
            if (sameSubcategory(item) && tryAdd(item)) return picked;
        }
    }

    // 3) Same category (e.g. all Stay)
    for (const item of byId.values()) {
        if (sameCategory(item) && tryAdd(item)) return picked;
    }

    return picked;
}

/** Lowercase letters/digits only so "olpejeta" matches "Ol Pejeta". */
export function compactSearchText(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '');
}

export function filterListings(
    items,
    {
        categoryKey = null,
        subcategory = null,
        propertyType = null,
        query = '',
        location = null,
        minRating = 0,
        openNow = false,
    } = {},
) {
    const tokens = String(query || '')
        .trim()
        .toLowerCase()
        .split(/[\s,.;:\/\\|]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
    const area = location && location !== 'all' ? location : null;

    return items.filter((item) => {
        if (categoryKey && item.categoryKey !== categoryKey) return false;
        if (subcategory && !listingHasSubcategory(item, subcategory)) return false;
        if (propertyType && item.propertyType !== propertyType) return false;
        if (minRating > 0 && (item.rating ?? 0) < minRating) return false;
        if (openNow && item.isOpen === false) return false;
        if (area && item.location !== area && item.area !== area && item.city !== area) {
            return false;
        }

        if (tokens.length === 0) return true;

        const haystack = [
            item.title,
            item.slug,
            item.location,
            item.area,
            item.city,
            item.address,
            item.venue,
            item.category,
            subcategoryLabel(item, ' '),
            item.propertyType,
            item.tagline,
            item.description,
            item.about,
            item.phone,
            item.whatsapp,
            item.email,
            ...(Array.isArray(item.amenities) ? item.amenities : []),
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        const compactHaystack = compactSearchText(haystack);

        return tokens.every((token) => {
            if (haystack.includes(token)) {
                return true;
            }

            const compactToken = compactSearchText(token);

            return (
                compactToken.length > 0 &&
                compactHaystack.includes(compactToken)
            );
        });
    });
}
