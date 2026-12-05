import { verifySession } from "@/lib/dal";
import { logout } from "@/app/login/actions";
import * as queries from "@/lib/queries";
import Button from "@/components/ui/Button";
import { fmt } from "@/utils";
import styles from "./UserStatus.module.css";

// Who is signed in, and the sign-out button
export default async function UserStatus() {
    const auth = await verifySession();
    const [me] = await queries.userFromUniversityId(auth.universityId!);
    const name = me ? `${me.firstName} ${me.lastName}` : auth.universityId;

    return (
        <div className={styles.status}>
            <span className={styles.name}>
                {name} <span className={styles.role}>({fmt.userRole(auth.role)})</span>
            </span>
            <form action={logout}>
                <Button type="submit" variant="secondary" size="small">
                    Sign out
                </Button>
            </form>
        </div>
    );
}
