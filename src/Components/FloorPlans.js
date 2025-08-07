import dynamic from 'next/dynamic';
import { useMediaQuery } from 'react-responsive';
const Component8mv = dynamic(() => import('./Component8mv'));
const Component8dv = dynamic(() => import('./Component8dv'));

export default function FloorPlans(){
    const isMobile = useMediaQuery({ query: '(min-width: 1024px)' });
    return isMobile ? <Component8dv/>: <Component8mv/> 
}
