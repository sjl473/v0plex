"use client"

import React, {createContext, ReactNode, useContext} from 'react';
import {ListItem, UnorderedList} from '@carbon/react';


const ListNestingContext = createContext(false);

interface ListProps {
    children: ReactNode;
    className?: string;
}

export function Ulvmd({children, className}: ListProps) {

    const isNested = useContext(ListNestingContext);


    if (isNested) {
        return (<ListNestingContext.Provider value={true}>
                <UnorderedList
                    nested={true}
                    isExpressive={false}
                    className={className}
                >
                    {children}
                </UnorderedList>
            </ListNestingContext.Provider>);
    }

    return (<ListNestingContext.Provider value={true}>
            <UnorderedList
                nested={false}
                isExpressive={false}
                className={className}
            >
                {children}
            </UnorderedList>
        </ListNestingContext.Provider>);
}

export function Livmd({children, className}: ListProps) {
    return (<ListItem className={className}>
            {children}
        </ListItem>);
}