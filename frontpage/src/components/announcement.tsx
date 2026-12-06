"use client";

import { Theme, OrderedList, ListItem } from "@carbon/react";
import styles from "./announcement.module.css";

export function Announcement() {
  return (
    <Theme>
      <p className={`cds--type-body-long-01 ${styles.intro}`}>
        信贷相关知识速查网站
      </p>
      <OrderedList className={styles.list}>
        <ListItem>此网站现为试运行阶段。</ListItem>
        <ListItem>
          此网站的内容源自现在e学院的操作手册, 我部对其以网站的形式进行了归纳整合。
        </ListItem>
        <ListItem>
          此网站的内容需要业务条线管理部门和各经营单位共同完善, 如对内容有疑义或有供稿意向, 请通过邮件方式联络我部开发一处。
        </ListItem>
        <ListItem>
          此网站登记内容仅作为业务知识参考, 不作为业务操作刚性依据, 请各单位进行业务操作以行内规章制度为准。
        </ListItem>
        <ListItem>
          各单位可提供的供稿内容: 与我行主营业务相关的知识类文章、操作手册、业务调研。
        </ListItem>
      </OrderedList>
      <br></br>
      <br></br>
    </Theme>
  );
}
