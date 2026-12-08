"use client"

import React, {createContext, ReactNode, useContext} from 'react';
import {OrderedList} from '@carbon/react';

const ListNestingContext = createContext(false);

interface ListProps {
    children: ReactNode;
    className?: string;
}

export function Olvmd({children, className}: ListProps) {
    const isNested = useContext(ListNestingContext);
    const style = {marginLeft: '1.5rem'};

    if (isNested) {
        return (<ListNestingContext.Provider value={true}>
                <OrderedList
                    nested={true}
                    isExpressive={false}
                    className={className}
                    style={style}
                >
                    {children}
                </OrderedList>
            </ListNestingContext.Provider>);
    }

    return (<ListNestingContext.Provider value={true}>
            <OrderedList
                nested={false}
                isExpressive={false}
                className={className}
                style={style}
            >
                {children}
            </OrderedList>
        </ListNestingContext.Provider>);
}