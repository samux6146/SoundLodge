import {useState, useEffect} from 'react';

const getOrientation = () => screen.orientation.type;

export const useScreenOrientation = () => {
    const [orientation, setOrientation] = useState(getOrientation());

    useEffect(() => {
        const handleOrientationChange = () => setOrientation(getOrientation());

        screen.orientation.addEventListener('change', handleOrientationChange);

        return () => screen.orientation.removeEventListener('change', handleOrientationChange);
    }, []);

    return orientation;
};

export const isLandscape = () => {
    const screenOrientation = useScreenOrientation();

    if (screenOrientation == "landscape-primary" || screenOrientation == "landscape-secondary"){
        return true
    }
    return false

};