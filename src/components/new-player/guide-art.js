import art from './guide-art.json';

const img = (key, alt = '') => '<img src="' + art[key] + '" alt="' + alt + '">';
export { art, img };
